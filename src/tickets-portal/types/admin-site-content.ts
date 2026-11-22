export type TickerItem = { _id: string; eventSlug: string; text: string; isActive: boolean; createdAt?: string };

export type ScheduleItem = {
  _id: string;
  eventSlug: string;
  phase: string;
  type: string;
  title: string;
  description?: string;
  startsAt: string;
  endsAt?: string;
  when?: string;
  venue?: string;
  venueLabel?: string;
  order: number;
};

export type ContentPage<T> = { items: T[]; total: number; page: number; limit: number };
export type ContentActionState = { error?: string; notice?: string };
