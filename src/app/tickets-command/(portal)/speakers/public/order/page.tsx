import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { ticketsApiGet } from '@/tickets-portal/lib/tickets-api.server';
import { fetchEventOptions } from '@/tickets-portal/data/event-options-read';
import { EventFilter } from '@/tickets-portal/components/ui/EventFilter';
import { SpeakerOrderList } from '@/tickets-portal/components/speakers/SpeakerOrderList';
import type { SpeakerOrderItem } from '@/tickets-portal/types/public-speakers';

export const dynamic = 'force-dynamic';

const EVENT_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export default async function PublicSpeakersOrderPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event: rawEvent } = await searchParams;
  const event = rawEvent?.trim() || undefined;
  const validEvent = event && EVENT_SLUG.test(event) ? event : undefined;
  const events = await fetchEventOptions();

  let content: React.ReactNode;
  if (!validEvent) {
    content = <p className="rounded-xl border border-stone-200 bg-white px-5 py-8 text-center text-sm text-stone-500">{event ? 'That event is not valid. Pick one from the list.' : 'Pick an event to set the order of its speakers.'}</p>;
  } else {
    try {
      const speakers = await ticketsApiGet<SpeakerOrderItem[]>(`/admin/public-speakers/ordering?event=${encodeURIComponent(validEvent)}`);
      content = <SpeakerOrderList key={speakers.map((s) => `${s._id}:${s.order}`).join('|')} eventSlug={validEvent} speakers={speakers} />;
    } catch (error) {
      unstable_rethrow(error);
      content = (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          Could not load speakers. {error instanceof Error ? error.message : 'Please try again.'}
        </div>
      );
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <Link href={`/tickets-command/speakers/public${validEvent ? `?event=${encodeURIComponent(validEvent)}` : ''}`} className="text-sm font-medium text-stone-500 hover:text-stone-900">← Public speakers</Link>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Speaker management</p>
        <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-stone-900">Speaker order</h1>
        <p className="mt-2 max-w-2xl text-[15px] text-stone-600">Set the order speakers appear on the event site, first to last. Hidden speakers keep a place but are not shown. A speaker added later is placed last.</p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <EventFilter events={events} label="Select an event" />
      </div>
      {content}
    </div>
  );
}
