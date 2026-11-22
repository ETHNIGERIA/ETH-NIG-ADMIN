'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { Check, Eye, EyeOff, Trash2 } from 'lucide-react';
import { addTickerAction, deleteTickerAction, updateTickerAction } from '@/tickets-portal/actions/ticker';
import { ConfirmDialog } from '@/tickets-portal/components/ui/ConfirmDialog';
import type { ContentActionState, TickerItem } from '@/tickets-portal/types/admin-site-content';

const inputClass = 'w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-900/10';
const iconButton = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-50';

function Feedback({ state }: { state: ContentActionState }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-red-700">{state.error}</p>;
  if (state.notice) return <p role="status" className="text-sm font-medium text-emerald-700">{state.notice}</p>;
  return null;
}

function Row({ eventId, item }: { eventId: string; item: TickerItem }) {
  const [text, setText] = useState(item.text);
  const [feedback, setFeedback] = useState<ContentActionState>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();


  const run = (task: () => Promise<ContentActionState>) =>
    start(async () => setFeedback(await task()));
  const dirty = text.trim() !== item.text;

  return (
    <li className="space-y-1.5 py-3">
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`ticker-${item._id}`}>Ticker text</label>
        <input id={`ticker-${item._id}`} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} disabled={pending}
          className={`${inputClass} ${item.isActive ? '' : 'text-stone-400'}`} />
        <button type="button" aria-label="Save text" title="Save text" disabled={pending || !dirty} className={iconButton}
          onClick={() => run(() => updateTickerAction(eventId, item._id, { text }))}><Check className="h-4 w-4" /></button>
        <button type="button" aria-label={item.isActive ? 'Hide from site' : 'Show on site'} title={item.isActive ? 'Hide from site' : 'Show on site'} disabled={pending} className={iconButton}
          onClick={() => run(() => updateTickerAction(eventId, item._id, { isActive: !item.isActive }))}>
          {item.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
        <button type="button" aria-label="Delete entry" title="Delete entry" disabled={pending} className={`${iconButton} text-red-700`} onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /></button>
      </div>
      <Feedback state={feedback} />
      <ConfirmDialog isOpen={confirmDelete} variant="danger" title="Delete ticker entry" description={`“${item.text}” will be removed from the homepage ticker.`}
        confirmLabel="Delete" isLoading={pending} onClose={() => setConfirmDelete(false)}
        onConfirm={async () => { setConfirmDelete(false); run(() => deleteTickerAction(eventId, item._id)); }} />
    </li>
  );
}

export function TickerManager({ eventId, items }: { eventId: string; items: TickerItem[] }) {
  const [state, formAction, pending] = useActionState(addTickerAction, {} as ContentActionState);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.notice) formRef.current?.reset(); }, [state]);

  return (
    <div className="space-y-6">
      <form ref={formRef} action={formAction} className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <input type="hidden" name="eventId" value={eventId} />
        <label htmlFor="ticker-raw" className="block text-sm font-medium text-stone-800">Quick add</label>
        <textarea id="ticker-raw" name="raw" rows={4} required className={inputClass}
          placeholder={'One entry per line, or comma-separated on a single line.\nLagos, Nigeria\n27–28 November 2026'} />
        <p className="text-xs text-stone-500">If the paste has several lines, commas stay inside entries. Entries already listed are skipped. Up to 100 at a time, 120 characters each.</p>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{pending ? 'Adding…' : 'Add to ticker'}</button>
          <Feedback state={state} />
        </div>
      </form>

      <section className="rounded-xl border border-stone-200 bg-white px-5 shadow-sm">
        {items.length === 0
          ? <p className="py-14 text-center text-sm text-stone-500">No entries yet. The public site shows its default ticker until you add some.</p>
          : <ul className="divide-y divide-stone-100">{items.map((item) => <Row key={`${item._id}:${item.text}`} eventId={eventId} item={item} />)}</ul>}
      </section>
    </div>
  );
}
