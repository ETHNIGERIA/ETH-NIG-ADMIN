'use server';

import { revalidatePath } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { ticketsApiDelete, ticketsApiGet, ticketsApiPost, ticketsApiPut } from '@/tickets-portal/lib/tickets-api.server';
import { revalidateFrontend } from '@/tickets-portal/lib/revalidate-frontend';
import { zonedWallTimeToIso } from '@/tickets-portal/lib/zoned-time';
import { SCHEDULE_SECTION_OPTIONS, SCHEDULE_TYPE_OPTIONS } from '@/tickets-portal/lib/schedule-options';
import type { AdminEvent } from '@/tickets-portal/types/admin-events';
import type { ContentActionState, ScheduleItem } from '@/tickets-portal/types/admin-site-content';

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const SECTIONS: readonly string[] = SCHEDULE_SECTION_OPTIONS.map((o) => o.value);
const TYPES: readonly string[] = SCHEDULE_TYPE_OPTIONS.map((o) => o.value);
const listPath = (eventId: string) => `/tickets-command/events-v2/${eventId}/schedule`;

async function mainEvent(eventId: string): Promise<AdminEvent> {
  if (!OBJECT_ID.test(eventId)) throw new Error('Invalid event.');
  const event = await ticketsApiGet<AdminEvent>(`/admin/events/${eventId}`);
  if (event.kind === 'side') throw new Error('Invalid event.');
  return event;
}

function isHttpUrl(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Validates the form and converts event-zone wall times to ISO instants. */
function readItem(form: FormData, event: AdminEvent) {
  const text = (key: string) => String(form.get(key) ?? '').trim();
  const section = text('section');
  const type = text('type');
  const track = text('track');
  const linkUrl = text('linkUrl');
  const linkLabel = text('linkLabel');
  const title = text('title');
  const order = Number(text('order') || '0');
  if (!SECTIONS.includes(section)) throw new Error('Choose a section.');
  if (!TYPES.includes(type)) throw new Error('Choose a session type.');
  if (track.length > 80) throw new Error('Room or track must be 80 characters or fewer.');
  if (linkUrl && !isHttpUrl(linkUrl)) throw new Error('Enter the link as a full web address starting with http:// or https://.');
  if (linkUrl.length > 500) throw new Error('The link must be 500 characters or fewer.');
  if (linkLabel.length > 80) throw new Error('The link label must be 80 characters or fewer.');
  if (!title || title.length > 160) throw new Error('Enter a title of up to 160 characters.');
  if (!Number.isSafeInteger(order) || order < 0) throw new Error('Order must be a whole number of zero or greater.');

  const zone = event.timezone || 'Africa/Lagos';
  const date = text('date');
  const startsAt = zonedWallTimeToIso(date, text('startTime'), zone);
  if (!startsAt) throw new Error('Enter a valid date and start time.');
  const endTime = text('endTime');
  const endsAt = endTime ? zonedWallTimeToIso(date, endTime, zone) : null;
  if (endTime && !endsAt) throw new Error('Enter a valid end time.');
  if (endsAt && Date.parse(endsAt) < Date.parse(startsAt)) throw new Error('End time must not be before the start time.');

  return {
    eventSlug: event.slug,
    section,
    type,
    title,
    description: text('description'),
    startsAt,
    ...(endsAt ? { endsAt } : {}),
    when: text('when'),
    venue: text('venue'),
    venueLabel: text('venueLabel'),
    track,
    linkUrl,
    linkLabel,
    order,
  };
}

async function afterWrite(eventId: string) {
  revalidatePath(listPath(eventId));
  await revalidateFrontend('schedule');
}

export async function createScheduleAction(_state: ContentActionState, form: FormData): Promise<ContentActionState> {
  const eventId = String(form.get('eventId') ?? '');
  let refreshed = false;
  try {
    const event = await mainEvent(eventId);
    await ticketsApiPost<ScheduleItem>('/admin/schedule', readItem(form, event));
    revalidatePath(listPath(eventId));
    refreshed = await revalidateFrontend('schedule');
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : 'Could not create the item.' };
  }
  redirect(`${listPath(eventId)}?created=1${refreshed ? '' : '&stale=1'}`);
}

export async function updateScheduleAction(_state: ContentActionState, form: FormData): Promise<ContentActionState> {
  const eventId = String(form.get('eventId') ?? '');
  const id = String(form.get('id') ?? '');
  let refreshed = false;
  try {
    if (!OBJECT_ID.test(id)) throw new Error('Invalid item.');
    const event = await mainEvent(eventId);
    const existing = await ticketsApiGet<ScheduleItem>(`/admin/schedule/${id}`);
    if (existing.eventSlug !== event.slug) throw new Error('This item belongs to another event.');
    await ticketsApiPut<ScheduleItem>(`/admin/schedule/${id}`, readItem(form, event));
    revalidatePath(listPath(eventId));
    refreshed = await revalidateFrontend('schedule');
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : 'Could not update the item.' };
  }
  redirect(`${listPath(eventId)}?updated=1${refreshed ? '' : '&stale=1'}`);
}

export async function deleteScheduleAction(eventId: string, id: string): Promise<ContentActionState> {
  try {
    if (!OBJECT_ID.test(id)) throw new Error('Invalid item.');
    const event = await mainEvent(eventId);
    const existing = await ticketsApiGet<ScheduleItem>(`/admin/schedule/${id}`);
    if (existing.eventSlug !== event.slug) throw new Error('This item belongs to another event.');
    await ticketsApiDelete(`/admin/schedule/${id}`);
    await afterWrite(eventId);
    return {};
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : 'Could not delete the item.' };
  }
}
