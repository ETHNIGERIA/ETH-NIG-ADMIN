export const CERTIFICATE_CATEGORIES = [
  { value: 'attendance', label: 'Attendance', organisation: false },
  { value: 'speaker', label: 'Speaker Recognition', organisation: false },
  { value: 'contributor', label: 'Contributor Recognition', organisation: false },
  { value: 'partner', label: 'Partner Appreciation', organisation: true },
  { value: 'sponsor', label: 'Sponsor Appreciation', organisation: true },
] as const;

export type CertificateCategory = (typeof CERTIFICATE_CATEGORIES)[number]['value'];

export const categoryLabel = (value?: string) =>
  CERTIFICATE_CATEGORIES.find((c) => c.value === value)?.label;

export const DETAIL_PLACEHOLDER = '{detail}';

export type Box = { x: number; y: number; width: number; height: number };

export type CertificateTemplate = {
  _id: string;
  name: string;
  /** Absent only on templates saved before templates had a type. */
  category?: CertificateCategory;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  /** Present when the design prints a sentence using the session or contribution. */
  detailText?: string;
};

export type CertificateTemplatePage = {
  items: CertificateTemplate[];
  total: number;
  page: number;
  limit: number;
};

export type Certificate = {
  certificateId: string;
  recipientName: string;
  recipientEmail?: string;
  categoryLabel: string;
  editionName: string;
  detail?: string;
  issuedAt: string;
  status: 'valid' | 'revoked';
  verifyUrl: string;
  emailStatus?: EmailStatus;
  emailError?: string;
};

/** Mirrors the API's limit: a longer list is rejected, never cut short. */
export const MAX_BATCH_RECIPIENTS = 200;

export type EmailStatus = 'queued' | 'preparing' | 'sending' | 'sent' | 'failed' | 'unknown' | 'cancelled';

export const EMAIL_STATUS_LABELS: Record<EmailStatus, string> = {
  queued: 'Email queued',
  preparing: 'Email sending',
  sending: 'Email sending',
  sent: 'Email sent',
  failed: 'Email failed',
  unknown: 'Email unconfirmed: check the mail provider',
  cancelled: 'Email cancelled',
};

export type Recipient = { name: string; email: string; detail: string };

export type BatchRow =
  | { status: 'created' | 'existing'; certificate: Certificate; emailStatus?: EmailStatus }
  | { status: 'invalid' | 'duplicate'; reason: string };

export type IssuedCertificatePage = {
  items: Certificate[];
  total: number;
  page: number;
  limit: number;
};

/** Where a bulk list can be loaded from, by certificate type. */
export const RECIPIENT_SOURCES: Partial<Record<string, { source: string; noun: string }>> = {
  speaker: { source: 'speakers', noun: 'speakers' },
  partner: { source: 'partners', noun: 'partners' },
  sponsor: { source: 'sponsors', noun: 'sponsors' },
};

export type RecipientPage = {
  /** `unassigned`: tied to no event, so the public site shows it under all. */
  items: (Recipient & { alreadyIssued: boolean; unassigned?: boolean })[];
  total: number;
  page: number;
  limit: number;
};
