'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { issueBatchAction, type BatchState } from '@/tickets-portal/actions/certificates';
import { EventCombobox } from '@/tickets-portal/components/ui/EventCombobox';
import { formFieldClass, formHintClass, formLabelClass } from '@/tickets-portal/components/ui/FormModal';
import { parseRecipients } from '@/tickets-portal/lib/parse-recipients';
import {
  CERTIFICATE_CATEGORIES,
  EMAIL_STATUS_LABELS,
  MAX_BATCH_RECIPIENTS,
  type BatchRow,
  type Recipient,
} from '@/tickets-portal/types/certificates';

const NO_EDITION = { id: '', name: 'Choose an edition' };
const MAX_FILE_BYTES = 200 * 1024;
const secondary = 'rounded-md border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900';
const cellClass = 'w-full rounded-md border px-2 py-1.5 text-[14px] text-stone-900';

type Row = Recipient & { key: string };

// A counter, not crypto.randomUUID, which is missing outside HTTPS and localhost.
let lastKey = 0;
const toRow = (recipient: Recipient): Row => ({ ...recipient, key: String((lastKey += 1)) });

function outcome(result: BatchRow) {
  if ('reason' in result)
    return <span className="text-red-700">Not issued: {result.reason}</span>;
  const { certificate, emailStatus } = result;
  return (
    <span className={certificate.status === 'valid' ? 'text-emerald-800' : 'text-amber-800'}>
      {result.status === 'created' ? 'Issued' : `Already issued (${certificate.status}) to ${certificate.recipientName}`}
      {' · '}
      <Link href={`/tickets-command/certificates/${certificate.certificateId}`} className="underline">
        {certificate.certificateId}
      </Link>
      {emailStatus ? ` · ${EMAIL_STATUS_LABELS[emailStatus]}` : ''}
    </span>
  );
}

export function BulkForm({ templateId, detailText }: { templateId: string; detailText?: string }) {
  const [category, setCategory] = useState<string>('attendance');
  const [edition, setEdition] = useState(NO_EDITION);
  const [rows, setRows] = useState<Row[]>([]);
  const [pasted, setPasted] = useState('');
  const [sendEmail, setSendEmail] = useState(false);
  const [state, setState] = useState<BatchState>({});
  const [inputError, setInputError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const organisation = CERTIFICATE_CATEGORIES.find((c) => c.value === category)?.organisation;
  const needsEmail = !organisation || sendEmail;
  const missing = rows.filter(
    (row) => !row.name.trim() || (needsEmail && !row.email.trim()) || (detailText && !row.detail.trim()),
  ).length;
  const tooMany = rows.length > MAX_BATCH_RECIPIENTS;

  /** Results describe the list as submitted, so any change clears them. */
  function change(next: Row[]) {
    setRows(next);
    setState({});
  }

  function add(text: string) {
    try {
      const parsed = parseRecipients(text);
      if (!parsed.length) throw new Error('No rows found.');
      change([...rows, ...parsed.map(toRow)]);
      setPasted('');
      setInputError(null);
    } catch (error) {
      setInputError(error instanceof Error ? error.message : 'Could not read the list.');
    }
  }

  async function addFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setInputError('The CSV file is too large.');
    try {
      add(await file.text());
    } catch {
      setInputError('Could not read the file.');
    }
  }

  function generate() {
    if (
      sendEmail &&
      !window.confirm(`Email certificates to ${rows.length} recipient(s)? Sent email cannot be recalled.`)
    )
      return;
    startTransition(async () => {
      try {
        setState(
          await issueBatchAction({ templateId, eventId: edition.id, category, sendEmail, recipients: rows }),
        );
      } catch (error) {
        console.error('[certificate batch]', error);
        setState({ error: 'The request failed. Generating again is safe: nothing is issued twice.' });
      }
    });
  }

  const count = (status: BatchRow['status']) => state.rows?.filter((r) => r.status === status).length ?? 0;
  const input = (row: Row, index: number, key: keyof Recipient, label: string, required: boolean) => (
    <label className="block min-w-0">
      <span className="text-[12px] text-stone-500 sm:sr-only">{label}</span>
      <input
        value={row[key]}
        placeholder={label}
        aria-label={`${label}, row ${index + 1}`}
        aria-invalid={required && !row[key].trim()}
        disabled={pending}
        onChange={(e) => change(rows.map((r) => (r.key === row.key ? { ...r, [key]: e.target.value } : r)))}
        className={`${cellClass} ${required && !row[key].trim() ? 'border-red-400 bg-red-50' : 'border-stone-200'}`}
      />
    </label>
  );

  return (
    <div className="space-y-6">
      {/* Disables every control, the edition box included, while a run is in flight. */}
      <fieldset disabled={pending} className="grid min-w-0 max-w-xl gap-4">
        <div>
          <label htmlFor="edition" className={formLabelClass}>Event edition</label>
          <EventCombobox
            name="eventId"
            inputId="edition"
            initial={edition}
            emptyOption={NO_EDITION}
            optionLabel={(option) => option.name}
            onSelectionChange={(next) => {
              setEdition(next);
              setState({});
            }}
          />
        </div>
        <label className="block">
          <span className={formLabelClass}>Certificate type</span>
          <select
            value={category}
            disabled={pending}
            onChange={(e) => {
              setCategory(e.target.value);
              setState({});
            }}
            className={formFieldClass}
          >
            {CERTIFICATE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={formLabelClass}>Paste recipients</span>
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={4}
            placeholder={'name,email,detail\nAda Obi,ada@example.com,Opening keynote'}
            className={formFieldClass}
          />
          <p className={formHintClass}>CSV or cells copied from a spreadsheet: name, email, session or contribution.</p>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => add(pasted)} disabled={!pasted.trim() || pending} className={`${secondary} disabled:opacity-50`}>
            Add to list
          </button>
          <button type="button" onClick={() => change([...rows, toRow({ name: '', email: '', detail: '' })])} disabled={pending} className={secondary}>
            Add empty row
          </button>
          <label className="text-sm text-stone-700">
            Or CSV file <input type="file" accept=".csv,.tsv,.txt" disabled={pending} onChange={(e) => void addFile(e.target)} className="text-sm" />
          </label>
        </div>
        {inputError ? <p role="alert" className="text-sm text-red-700">{inputError}</p> : null}
      </fieldset>

      {rows.length ? (
        <ol className="space-y-2">
          {rows.map((row, index) => (
            <li key={row.key} className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                {input(row, index, 'name', 'Name', true)}
                {input(row, index, 'email', 'Email', needsEmail)}
                {input(row, index, 'detail', 'Session or contribution', Boolean(detailText))}
                <button type="button" onClick={() => change(rows.filter((r) => r.key !== row.key))} disabled={pending} className={secondary} aria-label={`Remove row ${index + 1}`}>
                  Remove
                </button>
              </div>
              {state.rows?.[index] ? <p className="mt-2 break-words text-[13px]">{outcome(state.rows[index])}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-lg border border-stone-200 bg-white px-6 py-8 text-center text-stone-500">No recipients yet.</p>
      )}

      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" checked={sendEmail} disabled={pending} onChange={(e) => { setSendEmail(e.target.checked); setState({}); }} />
          Email each recipient their certificate
        </label>
        <p className={formHintClass}>
          {rows.length} of at most {MAX_BATCH_RECIPIENTS} recipients.
          {missing ? ` ${missing} row(s) need the highlighted fields.` : ''}
        </p>
        {tooMany ? <p role="alert" className="text-sm text-red-700">Remove rows: one run takes at most {MAX_BATCH_RECIPIENTS}.</p> : null}
        {state.error ? <p role="alert" className="text-sm text-red-700">{state.error}</p> : null}
        {state.rows ? (
          <p role="status" className="text-sm text-stone-900">
            {count('created')} issued, {count('existing')} already issued, {count('invalid') + count('duplicate')} not issued.
          </p>
        ) : null}
        <button
          type="button"
          onClick={generate}
          disabled={pending || !edition.id || !rows.length || tooMany || missing > 0}
          className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? 'Generating…' : sendEmail ? 'Generate and email' : 'Generate'}
        </button>
      </div>
    </div>
  );
}
