// Must match SPEAKER_TOPIC_MAX / SPEAKER_SHORT_BIO_MAX in lbw-backend-2026 speaker.dto.ts.
export const SPEAKER_TOPIC_MAX = 160;
export const SPEAKER_SHORT_BIO_MAX = 200;

export type PublicSpeaker = {
  _id: string;
  name: string;
  title?: string;
  company?: string;
  bio?: string;
  topic?: string;
  shortBio?: string;
  avatarUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  eventSlug?: string;
  order: number;
  isActive: boolean;
};

export type PublicSpeakerPage = {
  items: PublicSpeaker[];
  total: number;
  page: number;
  limit: number;
};

/** One row of the reorder list: what `GET /admin/public-speakers/ordering` returns. */
export type SpeakerOrderItem = Pick<PublicSpeaker, '_id' | 'name' | 'title' | 'company' | 'avatarUrl' | 'order' | 'isActive'>;
