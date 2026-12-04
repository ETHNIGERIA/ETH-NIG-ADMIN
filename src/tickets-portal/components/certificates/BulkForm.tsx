'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { issueBatchAction, loadRecipientsAction, type BatchState } from '@/tickets-portal/actions/certificates';
import { EventCombobox } from '@/tickets-portal/components/ui/EventCombobox';
import { formFieldClass, formHintClass, formLabelClass } from '@/tickets-portal/components/ui/FormModal';
import { CategorySelect } from './CategorySelect';
import { parseRecipients } from '@/tickets-portal/lib/parse-recipients';
import {
  ATTENDEE_CHECK_IN,
  ATTENDEE_PAYMENT,
  CERTIFICATE_CATEGORIES,
  DEFAULT_ATTENDEE_FILTERS,
  EMAIL_STATUS_LABELS,
  MAX_BATCH_RECIPIENTS,
  RECIPIENT_SOURCES,
  type BatchRow,
  type AttendeeFilters,
  type CertificateCategory,
  type Recipient,
} from '@/tickets-portal/types/certificates';

const NO_EDITION = { id: '', name: 'Choose an edition' };
const MAX_FILE_BYTES = 200 * 1024;
const secondary = 'rounded-md border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900';
const cellClass = 'w-full rounded-md border px-2 py-1.5 text-[14px] text-stone-900';

type Row = Recipient & { key: string; note?: string; sourced?: boolean };
/** The page of a source the list came from; null for a typed or pasted list. */
type Loaded = { page: number; limit: number; total: number; edited?: boolean } | null;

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

export function BulkForm({
  templateId,
  templateCategory,
  detailText,
}: {
  templateId: string;
  templateCategory?: CertificateCategory;
  detailText?: string;
}) {
  const [category, setCategory] = useState<string>(templateCategory ?? '');
  const [edition, setEdition] = useState(NO_EDITION);
  const [rows, setRows] = useState<Row[]>([]);
  const [pasted, setPasted] = useState('');
  const [sendEmail, setSendEmail] = useState(false);
  const [state, setState] = useState<BatchState>({});
  const [inputError, setInputError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded>(null);
  const [filters, setFilters] = useState(DEFAULT_ATTENDEE_FILTERS);
  // Remounting the event box puts it back when a change of event is declined.
  const [pickerKey, setPickerKey] = useState(0);
  const [loading, startLoading] = useTransition();
  const [generating, startGenerating] = useTransition();
  const pending = loading || generating;

  const organisation = CERTIFICATE_CATEGORIES.find((c) => c.value === category)?.organisation;
  const needsEmail = !organisation || sendEmail;
  const missing = rows.filter(
    (row) => !row.name.trim() || (needsEmail && !row.email.trim()) || (detailText && !row.detail.trim()),
  ).length;
  const tooMany = rows.length > MAX_BATCH_RECIPIENTS;
  const source = RECIPIENT_SOURCES[category];
  const attendees = source?.source === 'attendees';

  /** Results describe the list as submitted, so any change clears them. */
  function change(next: Row[]) {
    setRows(next);
    setState({});
  }

  /** Remembers that a loaded row was changed or removed, so it is not lost silently. */
  function touch(row: Row) {
    if (row.sourced) setLoaded((current) => current && { ...current, edited: true });
  }

  /**
   * A loaded list belongs to one event, type and filter; drop it when any changes.
   * Returns false when the admin keeps their edits, so the change must not happen.
   */
  function dropLoaded() {
    if (loaded?.edited && !window.confirm('Discard the loaded list and your edits to it?')) return false;
    if (loaded) {
      // Rows typed or pasted by hand stay.
      setRows((current) => current.filter((row) => !row.sourced));
      setLoaded(null);
    }
    setState({});
    return true;
  }

  function load(page: number) {
    if (!source) return;
    if (rows.length && !window.confirm('Replace the current list? Your edits to it will be lost.')) return;
    setInputError(null);
    startLoading(async () => {
      try {
        const { result, error } = await loadRecipientsAction(source.source, edition.id, page, filters);
        if (!result) return setInputError(error ?? 'Could not load the list.');
        change(
          result.items.map(({ alreadyIssued, unassigned, tickets, ...recipient }) => ({
            ...toRow(recipient),
            sourced: true,
            note:
              [
                alreadyIssued ? 'Already has a certificate: generating will not issue another.' : '',
                unassigned ? 'Not tied to any event: remove it if it was not part of this one.' : '',
                tickets ? `${tickets} tickets under this email: names of other ticket holders are not recorded.` : '',
                recipient.name ? '' : 'No name was recorded: type one, or remove the row.',
              ]
                .filter(Boolean)
                .join(' ') || undefined,
          })),
        );
        setLoaded({ page: result.page, limit: result.limit, total: result.total });
      } catch (error) {
        console.error('[certificate recipients]', error);
        setInputError('Could not load the list. Try again.');
      }
    });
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
    startGenerating(async () => {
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

  const filterSelect = (key: keyof AttendeeFilters, label: string, options: { value: string; label: string }[]) => (
    <label className="block min-w-0">
      <span className={formLabelClass}>{label}</span>
      <select
        value={filters[key]}
        onChange={(e) => {
          if (dropLoaded()) setFilters({ ...filters, [key]: e.target.value });
        }}
        className={formFieldClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );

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
        onChange={(e) => {
          touch(row);
          change(rows.map((r) => (r.key === row.key ? { ...r, [key]: e.target.value, note: undefined } : r)));
        }}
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
            key={pickerKey}
            name="eventId"
            inputId="edition"
            initial={edition}
            emptyOption={NO_EDITION}
            optionLabel={(option) => option.name}
            onSelectionChange={(next) => {
              if (next.id !== edition.id && !dropLoaded()) return setPickerKey((key) => key + 1);
              setEdition(next);
            }}
          />
        </div>
        {templateCategory ? null : (
          <CategorySelect
            value={category}
            onChange={(next) => {
              if (dropLoaded()) setCategory(next);
            }}
          />
        )}
        {source ? (
          <div>
            {attendees ? (
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                {filterSelect('checkIn', 'Attendance', ATTENDEE_CHECK_IN)}
                {filterSelect('payment', 'Payment', ATTENDEE_PAYMENT)}
              </div>
            ) : null}
            <button type="button" onClick={() => load(1)} disabled={!edition.id || pending} className={`${secondary} disabled:opacity-50`}>
              Load this event’s {source.noun}
            </button>
            <p role="status" className={formHintClass}>
              {!edition.id
                ? 'Choose an edition first.'
                : loaded
                  ? loaded.total
                    ? `Loaded ${(loaded.page - 1) * loaded.limit + 1}–${Math.min(loaded.page * loaded.limit, loaded.total)} of ${loaded.total} ${source.noun}. Check and edit them below.`
                    : attendees
                      ? 'No confirmed attendees match these filters.'
                      : `This event has no active ${source.noun}.`
                  : 'Or paste, upload or type a list below.'}
            </p>
            {loaded && loaded.page * loaded.limit < loaded.total ? (
              <button type="button" onClick={() => load(loaded.page + 1)} disabled={pending} className={`${secondary} mt-2`}>
                Load the next page
              </button>
            ) : null}
          </div>
        ) : null}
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
                <button type="button" onClick={() => { touch(row); change(rows.filter((r) => r.key !== row.key)); }} disabled={pending} className={secondary} aria-label={`Remove row ${index + 1}`}>
                  Remove
                </button>
              </div>
              {state.rows?.[index] ? (
                <p className="mt-2 break-words text-[13px]">{outcome(state.rows[index])}</p>
              ) : row.note ? (
                <p className="mt-2 text-[13px] text-amber-800">{row.note}</p>
              ) : null}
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
          disabled={pending || !edition.id || !category || !rows.length || tooMany || missing > 0}
          className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {generating ? 'Generating…' : sendEmail ? 'Generate and email' : 'Generate'}
        </button>
      </div>
    </div>
  );
}
