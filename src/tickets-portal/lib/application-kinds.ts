/** Application kinds reviewable in the event console; one source for routes, API paths and labels. */
export const APPLICATION_KINDS = {
  speakers: { api: 'speaker-applications', listTitle: 'Speaker applications', singular: 'Speaker' },
  sponsors: { api: 'sponsor-applications', listTitle: 'Sponsor applications', singular: 'Sponsor' },
  partners: { api: 'partner-applications', listTitle: 'Partner applications', singular: 'Partner' },
} as const;

export type ApplicationKind = keyof typeof APPLICATION_KINDS;

export function isApplicationKind(value: string): value is ApplicationKind {
  return Object.hasOwn(APPLICATION_KINDS, value);
}
