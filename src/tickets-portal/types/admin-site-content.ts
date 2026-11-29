export type TickerItem = { _id: string; eventSlug: string; text: string; isActive: boolean; createdAt?: string };

export type ScheduleItem = {
  _id: string;
  eventSlug: string;
  /** Missing on items saved before sections existed. */
  section?: string;
  /** Legacy grouping; no longer edited. */
  phase?: string;
  type: string;
  title: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  when?: string;
  venue?: string;
  venueLabel?: string;
  /** Optional room or track, e.g. for breakout sessions. */
  track?: string;
  /** Optional link shown as a button on the public page (http or https). */
  linkUrl?: string;
  linkLabel?: string;
  order: number;
};

export type ContentPage<T> = { items: T[]; total: number; page: number; limit: number };
export type ContentActionState = { error?: string; notice?: string };
