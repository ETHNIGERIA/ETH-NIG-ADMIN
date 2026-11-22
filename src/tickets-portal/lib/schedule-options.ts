/** Keep in sync with SCHEDULE_PHASES / SCHEDULE_TYPES in the backend and PHASES / TYPE_LABELS on the public schedule page. */
export const SCHEDULE_PHASE_OPTIONS = [
  { value: 'masterclass', label: 'Master Class' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'pitchathon', label: 'Pitchathon' },
  { value: 'summit', label: 'Summit' },
  { value: 'conference', label: 'Conference, Demo Day & Awards' },
] as const;

export const SCHEDULE_TYPE_OPTIONS = [
  { value: 'keynote', label: 'Keynote' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'panel', label: 'Panel' },
  { value: 'networking', label: 'Networking' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'pitch', label: 'Pitch' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'gala', label: 'Gala' },
  { value: 'event', label: 'Event' },
  { value: 'break', label: 'Break' },
] as const;

export const SCHEDULE_PAGE_SIZE = 50;
export const TICKER_PAGE_SIZE = 50;
