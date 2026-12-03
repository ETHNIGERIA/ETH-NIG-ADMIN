import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { CopyLinkButton } from '@/tickets-portal/components/certificates/CopyLinkButton';
import { EmailButton } from '@/tickets-portal/components/certificates/EmailButton';
import { TicketsLoadError } from '@/tickets-portal/components/TicketsLoadError';
import { ticketsApiGet } from '@/tickets-portal/lib/tickets-api.server';
import { EMAIL_STATUS_LABELS, type Certificate } from '@/tickets-portal/types/certificates';

const download = 'rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-900';

const DOWNLOAD_ERRORS: Record<string, string> = {
  '403': 'You do not have permission to download this file.',
  '409': 'The text does not fit this template, so the PDF cannot be made.',
  '503': 'The file could not be made right now. Try again.',
};

export default async function CertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ certificateId: string }>;
  searchParams: Promise<{ downloadFailed?: string }>;
}) {
  const { downloadFailed } = await searchParams;
  const { certificateId } = await params;
  let certificate: Certificate;
  try {
    certificate = await ticketsApiGet<Certificate>(`/admin/certificates/${encodeURIComponent(certificateId)}`);
  } catch (error) {
    unstable_rethrow(error);
    return (
      <TicketsLoadError
        title="Could not load the certificate"
        message={error instanceof Error ? error.message : 'Try again.'}
      />
    );
  }
  const files = `/tickets-command/certificate-files/${certificate.certificateId}`;
  const rows = [
    ['Recipient', certificate.recipientName],
    ['Email', certificate.recipientEmail ?? '—'],
    ['Type', certificate.categoryLabel],
    ['Edition', certificate.editionName],
    ['Session or contribution', certificate.detail ?? '—'],
    ['Issued', new Intl.DateTimeFormat('en-NG', { dateStyle: 'long', timeZone: 'Africa/Lagos' }).format(new Date(certificate.issuedAt))],
    ['Status', certificate.status === 'valid' ? 'Valid' : 'Revoked'],
    ['Certificate ID', certificate.certificateId],
    [
      'Email delivery',
      certificate.emailStatus
        ? `${EMAIL_STATUS_LABELS[certificate.emailStatus]}${certificate.emailError ? ` (${certificate.emailError})` : ''}`
        : 'Not requested',
    ],
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/tickets-command/certificates" className="text-sm underline">Back to certificates</Link>
      <h1 className="text-[28px] font-semibold tracking-tight text-stone-900">Certificate</h1>
      <dl className="divide-y divide-stone-100 rounded-lg border border-stone-200 bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-3">
            <dt className="text-[13px] text-stone-500">{label}</dt>
            <dd className="break-words text-[14px] text-stone-900 sm:col-span-2">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="select-all break-all rounded-md bg-stone-100 px-3 py-2 text-sm">{certificate.verifyUrl}</p>
      {downloadFailed ? (
        <p role="alert" className="text-sm text-red-700">
          {DOWNLOAD_ERRORS[downloadFailed] ?? 'The download failed. Try again.'}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <CopyLinkButton url={certificate.verifyUrl} />
        <a href={`${files}/pdf`} className={download}>Download PDF</a>
        <a href={`${files}/qr.png`} className={download}>Download QR PNG</a>
        {certificate.status === 'valid' && !['queued', 'preparing', 'sending'].includes(certificate.emailStatus ?? '') ? (
          <EmailButton certificateId={certificate.certificateId} again={Boolean(certificate.emailStatus)} />
        ) : null}
      </div>
    </div>
  );
}
