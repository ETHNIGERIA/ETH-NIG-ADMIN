/** Keep in sync with SCHEDULE_SECTIONS / SCHEDULE_TYPES in the backend and SCHEDULE_SECTIONS / TYPE_LABELS on the public schedule page. */
export const SCHEDULE_SECTION_OPTIONS = [
  { value: 'registration', label: 'Registration & Check-in' },
  { value: 'opening', label: 'Opening Session' },
  { value: 'main', label: 'Main Programme' },
  { value: 'breakout', label: 'Breakout Sessions' },
  { value: 'closing', label: 'Closing Session' },
] as const;

export const SCHEDULE_TYPE_OPTIONS = [
  { value: 'keynote', label: 'Keynote' },
  { value: 'panel', label: 'Panel' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'masterclass', label: 'Masterclass' },
  { value: 'fireside_chat', label: 'Fireside chat' },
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
