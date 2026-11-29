'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { createScheduleAction, updateScheduleAction } from '@/tickets-portal/actions/schedule';
import { SCHEDULE_SECTION_OPTIONS, SCHEDULE_TYPE_OPTIONS } from '@/tickets-portal/lib/schedule-options';
import { consoleField, consoleLabel } from '@/tickets-portal/components/events-v2/SectionHeader';
import type { ContentActionState } from '@/tickets-portal/types/admin-site-content';

export type ScheduleFormValues = {
  id?: string;
  section: string; type: string; title: string; description: string;
  date: string; startTime: string; endTime: string;
  when: string; venue: string; venueLabel: string; track: string; linkUrl: string; linkLabel: string; order: number;
};

export const EMPTY_SCHEDULE_VALUES: ScheduleFormValues = {
  section: 'main', type: 'event', title: '', description: '', date: '', startTime: '09:00', endTime: '',
  when: '', venue: '', venueLabel: '', track: '', linkUrl: '', linkLabel: '', order: 0,
};

export function ScheduleItemForm({ eventId, timezone, values, cancelHref }: { eventId: string; timezone: string; values: ScheduleFormValues; cancelHref: string }) {
  const [state, formAction, pending] = useActionState(values.id ? updateScheduleAction : createScheduleAction, {} as ContentActionState);

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <input type="hidden" name="eventId" value={eventId} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className={consoleLabel} htmlFor="sch-section">Section</label>
          <select id="sch-section" name="section" defaultValue={values.section} className={consoleField}>{SCHEDULE_SECTION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          <p className="mt-1.5 text-xs text-stone-500">Where the item appears on the public schedule.</p></div>
        <div><label className={consoleLabel} htmlFor="sch-type">Session type</label>
          <select id="sch-type" name="type" defaultValue={values.type} className={consoleField}>{SCHEDULE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          <p className="mt-1.5 text-xs text-stone-500">Tells attendees what to expect.</p></div>
      </div>
      <div><label className={consoleLabel} htmlFor="sch-track">Room or track <span className="font-normal text-stone-400">(optional)</span></label>
        <input id="sch-track" name="track" maxLength={80} defaultValue={values.track} className={consoleField} placeholder="Room B, or Payments track" />
        <p className="mt-1.5 text-xs text-stone-500">Shown next to the session type. Useful for breakout sessions so attendees know where to go.</p></div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className={consoleLabel} htmlFor="sch-link">Link <span className="font-normal text-stone-400">(optional)</span></label>
          <input id="sch-link" name="linkUrl" type="url" maxLength={500} defaultValue={values.linkUrl} className={consoleField} placeholder="https://" />
          <p className="mt-1.5 text-xs text-stone-500">Shown as a button on this item, for example a registration page.</p></div>
        <div><label className={consoleLabel} htmlFor="sch-link-label">Link label <span className="font-normal text-stone-400">(optional)</span></label>
          <input id="sch-link-label" name="linkLabel" maxLength={80} defaultValue={values.linkLabel} className={consoleField} placeholder="Register now" />
          <p className="mt-1.5 text-xs text-stone-500">Button text. Defaults to “Learn more”.</p></div>
      </div>

      <div><label className={consoleLabel} htmlFor="sch-title">Title</label>
        <input id="sch-title" name="title" required maxLength={160} defaultValue={values.title} className={consoleField} /></div>
      <div><label className={consoleLabel} htmlFor="sch-desc">Note <span className="font-normal text-stone-400">(optional)</span></label>
        <textarea id="sch-desc" name="description" rows={2} maxLength={600} defaultValue={values.description} className={consoleField} /></div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div><label className={consoleLabel} htmlFor="sch-date">Date</label>
          <input id="sch-date" name="date" type="date" required defaultValue={values.date} className={consoleField} /></div>
        <div><label className={consoleLabel} htmlFor="sch-start">Start time</label>
          <input id="sch-start" name="startTime" type="time" required defaultValue={values.startTime} className={consoleField} /></div>
        <div><label className={consoleLabel} htmlFor="sch-end">End time <span className="font-normal text-stone-400">(optional)</span></label>
          <input id="sch-end" name="endTime" type="time" defaultValue={values.endTime} className={consoleField} /></div>
      </div>
      <p className="-mt-2 text-xs text-stone-500">Times are in the event time zone ({timezone}).</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className={consoleLabel} htmlFor="sch-when">Date label <span className="font-normal text-stone-400">(optional)</span></label>
          <input id="sch-when" name="when" maxLength={80} defaultValue={values.when} className={consoleField} placeholder="6–10 Oct" />
          <p className="mt-1.5 text-xs text-stone-500">For milestones: replaces the time shown on the public page.</p></div>
        <div><label className={consoleLabel} htmlFor="sch-order">Order</label>
          <input id="sch-order" name="order" type="number" min={0} step={1} defaultValue={values.order} className={consoleField} />
          <p className="mt-1.5 text-xs text-stone-500">Lower numbers first; ties sort by start time.</p></div>
        <div><label className={consoleLabel} htmlFor="sch-venue">Venue <span className="font-normal text-stone-400">(optional)</span></label>
          <input id="sch-venue" name="venue" maxLength={200} defaultValue={values.venue} className={consoleField} /></div>
        <div><label className={consoleLabel} htmlFor="sch-vlabel">Venue label <span className="font-normal text-stone-400">(optional)</span></label>
          <input id="sch-vlabel" name="venueLabel" maxLength={80} defaultValue={values.venueLabel} className={consoleField} /></div>
      </div>

      {state.error ? <p role="alert" className="text-sm font-medium text-red-700">{state.error}</p> : null}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{pending ? 'Saving…' : values.id ? 'Save changes' : 'Add item'}</button>
        <Link href={cancelHref} className="text-sm font-medium text-stone-600 hover:text-stone-900">Cancel</Link>
      </div>
    </form>
  );
}
