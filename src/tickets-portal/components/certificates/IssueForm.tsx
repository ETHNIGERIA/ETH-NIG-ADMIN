'use client';

import Link from 'next/link';
import { startTransition, useActionState, useState } from 'react';
import { issueCertificateAction, type IssueState } from '@/tickets-portal/actions/certificates';
import { EventCombobox } from '@/tickets-portal/components/ui/EventCombobox';
import { formFieldClass, formHintClass, formLabelClass } from '@/tickets-portal/components/ui/FormModal';
import { CategorySelect } from './CategorySelect';
import { CERTIFICATE_CATEGORIES, DETAIL_PLACEHOLDER, type CertificateCategory } from '@/tickets-portal/types/certificates';

const NO_EDITION = { id: '', name: 'Choose an edition' };

export function IssueForm({
  templateId,
  templateCategory,
  detailText,
}: {
  templateId: string;
  templateCategory?: CertificateCategory;
  detailText?: string;
}) {
  const [state, action, pending] = useActionState<IssueState, FormData>(issueCertificateAction, {});
  // Controlled, so a rejected submission keeps what was typed.
  const [values, setValues] = useState({ category: templateCategory ?? '', recipientName: '', recipientEmail: '', detail: '' });
  // The result belongs to what was submitted; hide it once that changes.
  const [edited, setEdited] = useState(false);
  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    className: formFieldClass,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setValues((current) => ({ ...current, [name]: e.target.value })),
  });
  const organisation = CERTIFICATE_CATEGORIES.find((c) => c.value === values.category)?.organisation;
  const [edition, setEdition] = useState(NO_EDITION);

  return (
    <form
      // Not `action=`: React would reset the fields after every submission.
      onSubmit={(event) => {
        event.preventDefault();
        setEdited(false);
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      onChange={() => setEdited(true)}
      className="space-y-5"
    >
      <input type="hidden" name="templateId" value={templateId} />
      <div>
        <label htmlFor="edition" className={formLabelClass}>Event edition</label>
        <EventCombobox
          name="eventId"
          inputId="edition"
          initial={edition}
          emptyOption={NO_EDITION}
          optionLabel={(option) => option.name}
          onSelectionChange={setEdition}
        />
      </div>
      {templateCategory ? (
        <input type="hidden" name="category" value={templateCategory} />
      ) : (
        <CategorySelect
          value={values.category}
          onChange={(category) => setValues((current) => ({ ...current, category }))}
        />
      )}
      <label className="block">
        <span className={formLabelClass}>{organisation ? 'Organisation name' : 'Recipient name'}</span>
        <input {...field('recipientName')} required maxLength={120} />
      </label>
      <label className="block">
        <span className={formLabelClass}>Email{organisation ? ' (optional)' : ''}</span>
        <input {...field('recipientEmail')} type="email" required={!organisation} />
        <p className={formHintClass}>Used to avoid issuing twice. Never shown publicly.</p>
      </label>
      <label className="block">
        <span className={formLabelClass}>Session title or contribution{detailText ? '' : ' (optional)'}</span>
        <input {...field('detail')} required={Boolean(detailText)} maxLength={300} />
        <p className={formHintClass}>
          {detailText
            ? `Printed as “${detailText.replace(DETAIL_PLACEHOLDER, () => values.detail || '…')}” and shown on the public verification page.`
            : 'Shown on the public verification page.'}
        </p>
      </label>

      {state.error ? <p role="alert" className="text-sm text-red-700">{state.error}</p> : null}
      {state.existing && !edited ? (
        <div role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">
            Nothing new was issued. This recipient already has a {state.existing.status} certificate of this type for this edition, named “{state.existing.recipientName}”{state.existing.detail ? `, for “${state.existing.detail}”` : ''}.
          </p>
          <Link href={`/tickets-command/certificates/${state.existing.certificateId}`} className="mt-2 inline-block underline">
            Open certificate {state.existing.certificateId}
          </Link>
        </div>
      ) : null}
      <button disabled={pending || !edition.id || !values.category} className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {pending ? 'Issuing…' : 'Issue certificate'}
      </button>
    </form>
  );
}
