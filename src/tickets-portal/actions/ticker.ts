'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { ticketsApiDelete, ticketsApiGet, ticketsApiPatch, ticketsApiPost } from '@/tickets-portal/lib/tickets-api.server';
import { revalidateFrontend, STALE_NOTICE } from '@/tickets-portal/lib/revalidate-frontend';
import type { AdminEvent } from '@/tickets-portal/types/admin-events';
import type { ContentActionState, TickerItem } from '@/tickets-portal/types/admin-site-content';

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const TEXT_MAX = 120;

async function mainEvent(eventId: string): Promise<AdminEvent> {
  if (!OBJECT_ID.test(eventId)) throw new Error('Invalid event.');
  const event = await ticketsApiGet<AdminEvent>(`/admin/events/${eventId}`);
  if (event.kind === 'side') throw new Error('Invalid event.');
  return event;
}

/** Runs a write, then refreshes this page and the public site. */
async function write(eventId: string, fallbackError: string, run: () => Promise<string | void>): Promise<ContentActionState> {
  try {
    const notice = await run();
    revalidatePath(`/tickets-command/events-v2/${eventId}/ticker`);
    const refreshed = await revalidateFrontend('ticker');
    return refreshed ? { notice: notice || 'Saved.' } : { notice: STALE_NOTICE };
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : fallbackError };
  }
}

/** Quick add: one entry, several lines, or one comma-separated line. */
export async function addTickerAction(_state: ContentActionState, form: FormData): Promise<ContentActionState> {
  const eventId = String(form.get('eventId') ?? '');
  const raw = String(form.get('raw') ?? '');
  if (!raw.trim()) return { error: 'Enter at least one ticker entry.' };
  return write(eventId, 'Could not add entries.', async () => {
    const event = await mainEvent(eventId);
    const result = await ticketsApiPost<{ inserted: number; skipped: number }>('/admin/ticker/bulk', { eventSlug: event.slug, raw });
    return `Added ${result.inserted}${result.skipped ? `, skipped ${result.skipped} already listed` : ''}.`;
  });
}

export async function updateTickerAction(eventId: string, id: string, patch: { text?: string; isActive?: boolean }): Promise<ContentActionState> {
  if (!OBJECT_ID.test(id)) return { error: 'Invalid entry.' };
  if (patch.text !== undefined) {
    const text = patch.text.trim();
    if (!text || text.length > TEXT_MAX) return { error: `Enter 1–${TEXT_MAX} characters.` };
    patch = { ...patch, text };
  }
  return write(eventId, 'Could not update the entry.', async () => {
    await mainEvent(eventId);
    await ticketsApiPatch<TickerItem>(`/admin/ticker/${id}`, patch);
  });
}

export async function deleteTickerAction(eventId: string, id: string): Promise<ContentActionState> {
  if (!OBJECT_ID.test(id)) return { error: 'Invalid entry.' };
  return write(eventId, 'Could not delete the entry.', async () => {
    await mainEvent(eventId);
    await ticketsApiDelete(`/admin/ticker/${id}`);
  });
}
