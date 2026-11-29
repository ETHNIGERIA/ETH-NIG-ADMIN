'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { reorderPublicSpeakersAction } from '@/tickets-portal/actions/public-speakers';
import { useToast } from '@/tickets-portal/components/ui/ToastProvider';
import type { SpeakerOrderItem } from '@/tickets-portal/types/public-speakers';

const iconButton = 'inline-flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40';

/**
 * Edits a draft of one event's order. The page keys this component by the server order,
 * so a refresh after saving (or a 409 reload) discards the draft and starts from the saved order.
 */
export function SpeakerOrderList({ eventSlug, speakers }: { eventSlug: string; speakers: SpeakerOrderItem[] }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(speakers);

  const dirty = draft.some((speaker, index) => speaker._id !== speakers[index]?._id);

  function move(index: number, by: -1 | 1) {
    setDraft((rows) => {
      const target = index + by;
      if (target < 0 || target >= rows.length) return rows;
      const next = rows.slice();
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function save() {
    startTransition(async () => {
      const result = await reorderPublicSpeakersAction(eventSlug, draft.map((speaker) => speaker._id));
      if (result.error) {
        toast.error('Could not save the order', result.error);
        router.refresh();
        return;
      }
      toast.success('Order saved', 'Public pages refresh within about five minutes.');
      router.refresh();
    });
  }

  if (draft.length === 0) {
    return <p className="rounded-xl border border-stone-200 bg-white px-5 py-8 text-center text-sm text-stone-500">This event has no public speakers yet.</p>;
  }

  return (
    <div className="space-y-4">
      <ol className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white shadow-sm">
        {draft.map((speaker, index) => (
          <li key={speaker._id} className="flex items-center gap-3 px-4 py-3">
            <span className="w-7 shrink-0 text-right text-sm tabular-nums text-stone-400">{index + 1}</span>
            {speaker.avatarUrl ? (
              <img src={speaker.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-stone-200 object-cover" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-base font-semibold text-stone-500">{speaker.name.charAt(0)}</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-stone-900">{speaker.name}</p>
              <p className="truncate text-xs text-stone-500">{[speaker.title, speaker.company].filter(Boolean).join(' · ') || 'No role added'}</p>
            </div>
            {speaker.isActive ? null : <span className="shrink-0 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">Hidden</span>}
            <div className="flex shrink-0 gap-1.5">
              <button type="button" className={iconButton} aria-label={`Move ${speaker.name} up`} disabled={isPending || index === 0} onClick={() => move(index, -1)}>
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" className={iconButton} aria-label={`Move ${speaker.name} down`} disabled={isPending || index === draft.length - 1} onClick={() => move(index, 1)}>
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-end gap-3">
        {dirty ? <span className="text-sm text-stone-500">Unsaved changes</span> : null}
        <button type="button" onClick={save} disabled={!dirty || isPending} className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50">
          {isPending ? 'Saving…' : 'Save order'}
        </button>
      </div>
    </div>
  );
}
