'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BoxFields, BoxOverlay } from './BoxEditor';
import { CategorySelect } from './CategorySelect';
import { formFieldClass, formHintClass, formLabelClass } from '@/tickets-portal/components/ui/FormModal';
import { DETAIL_PLACEHOLDER, type Box } from '@/tickets-portal/types/certificates';

const MAX_BYTES = 3 * 1024 * 1024;
const SAMPLE_NAME = 'Oluwadamilare Adebayo-Okonkwo';
const DEFAULT_SENTENCE = `In appreciation of your contribution to ${DETAIL_PLACEHOLDER}.`;
const SAMPLE_DETAIL = 'the session title';
const ALIGNMENTS = [
  ['center', 'Centre'],
  ['left', 'Left'],
] as const;

export function TemplateForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [nameBox, setNameBox] = useState<Box>({ x: 0.15, y: 0.42, width: 0.7, height: 0.12 });
  const [qrBox, setQrBox] = useState<Box>({ x: 0.8, y: 0.72, width: 0.15, height: 0.24 });
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('#111111');
  const [align, setAlign] = useState<(typeof ALIGNMENTS)[number][0]>('center');
  const [hasSentence, setHasSentence] = useState(false);
  const [sentence, setSentence] = useState(DEFAULT_SENTENCE);
  const [detailBox, setDetailBox] = useState<Box>({ x: 0.15, y: 0.56, width: 0.7, height: 0.06 });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(next: File | undefined) {
    setError(null);
    if (next && next.size > MAX_BYTES) {
      setFile(null);
      setError('The image must be 3 MB or smaller.');
      return;
    }
    setFile(next ?? null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError('Choose a template image.');
      return;
    }
    if (hasSentence && sentence.split(DETAIL_PLACEHOLDER).length !== 2) {
      setError(`The sentence must contain ${DETAIL_PLACEHOLDER} exactly once.`);
      return;
    }
    setSaving(true);
    setError(null);
    const body = new FormData();
    body.set('name', String(new FormData(event.currentTarget).get('name') ?? ''));
    body.set('category', category);
    body.set('image', file);
    body.set('nameBox', JSON.stringify(nameBox));
    body.set('qrBox', JSON.stringify(qrBox));
    body.set('nameColor', color);
    body.set('textAlign', align);
    if (hasSentence) {
      body.set('detailBox', JSON.stringify(detailBox));
      body.set('detailText', sentence);
    }
    try {
      const response = await fetch('/tickets-command/certificate-files/template', { method: 'POST', body });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not save the template.');
      router.push('/tickets-command/certificates');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the template.');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block">
        <span className={formLabelClass}>Template name</span>
        <input name="name" required maxLength={100} className={formFieldClass} />
      </label>
      <CategorySelect value={category} onChange={setCategory} />
      <label className="block">
        <span className={formLabelClass}>Design (PNG or JPG, up to 3 MB)</span>
        <input type="file" accept="image/png,image/jpeg" onChange={(e) => pick(e.target.files?.[0])} className="text-sm" />
        <p className={formHintClass}>A saved template cannot be edited. To change it, create a new one.</p>
      </label>
      <label className="flex items-center gap-3">
        <span className="text-[13px] font-medium text-stone-700">Text colour</span>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </label>
      <fieldset className="flex items-center gap-4">
        <legend className={formLabelClass}>Text alignment</legend>
        {ALIGNMENTS.map(([value, text]) => (
          <label key={value} className="flex items-center gap-1.5 text-sm text-stone-700">
            <input type="radio" name="textAlign" checked={align === value} onChange={() => setAlign(value)} />
            {text}
          </label>
        ))}
      </fieldset>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" checked={hasSentence} onChange={(e) => setHasSentence(e.target.checked)} />
          Print a sentence with the session title or contribution
        </label>
        {hasSentence ? (
          <label className="block">
            <span className={formLabelClass}>Sentence</span>
            <input value={sentence} onChange={(e) => setSentence(e.target.value)} required maxLength={200} className={formFieldClass} />
            <p className={formHintClass}>
              {DETAIL_PLACEHOLDER} is replaced for each recipient. The sentence prints on one line.
            </p>
          </label>
        ) : null}
      </div>

      {preview ? (
        <>
          <p className={formHintClass}>
            Drag each box into place; drag its corner to resize. The preview text is approximate: check the PDF after issuing.
          </p>
          <div data-canvas className="relative select-none [container-type:inline-size]">
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
            <img src={preview} alt="Template design" className="block w-full" draggable={false} />
            <BoxOverlay label="Name" box={nameBox} onChange={setNameBox}>
              <span className="w-full whitespace-nowrap text-[2.8cqw]" style={{ color, textAlign: align }}>{SAMPLE_NAME}</span>
            </BoxOverlay>
            {hasSentence ? (
              <BoxOverlay label="Sentence" box={detailBox} onChange={setDetailBox}>
                <span className="w-full whitespace-nowrap text-[1.8cqw]" style={{ color, textAlign: align }}>
                  {sentence.replace(DETAIL_PLACEHOLDER, () => SAMPLE_DETAIL)}
                </span>
              </BoxOverlay>
            ) : null}
            <BoxOverlay label="QR code" box={qrBox} onChange={setQrBox}>
              <span className="flex aspect-square h-[85%] max-w-full items-center justify-center bg-white text-[11px] text-stone-500">QR</span>
            </BoxOverlay>
          </div>
          <BoxFields label="Name box" box={nameBox} onChange={setNameBox} />
          {hasSentence ? <BoxFields label="Sentence box" box={detailBox} onChange={setDetailBox} /> : null}
          <BoxFields label="QR box" box={qrBox} onChange={setQrBox} />
        </>
      ) : null}

      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
      <button disabled={saving || !file} className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {saving ? 'Saving…' : 'Save template'}
      </button>
    </form>
  );
}
