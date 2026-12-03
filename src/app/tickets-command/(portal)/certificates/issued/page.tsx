import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { TicketsLoadError } from '@/tickets-portal/components/TicketsLoadError';
import { EventFilter } from '@/tickets-portal/components/ui/EventFilter';
import { Pagination } from '@/tickets-portal/components/ui/Pagination';
import { fetchEventOptions } from '@/tickets-portal/data/event-options-read';
import { ADMIN_PAGE_SIZE, parseListParams, redirectIfPastLastPage, toQuery } from '@/tickets-portal/lib/list-params';
import { ticketsApiGet } from '@/tickets-portal/lib/tickets-api.server';
import { EMAIL_STATUS_LABELS, type IssuedCertificatePage } from '@/tickets-portal/types/certificates';

const BASE = '/tickets-command/certificates/issued';

export default async function IssuedCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; event?: string }>;
}) {
  const params = await searchParams;
  const { page, event } = parseListParams(params, []);
  const search = typeof params.search === 'string' ? params.search.trim() : '';
  // Resolves to null on failure; the filter says so rather than hiding.
  const eventOptions = fetchEventOptions();
  let result: IssuedCertificatePage;
  try {
    result = await ticketsApiGet<IssuedCertificatePage>(
      `/admin/certificates${toQuery({ page, limit: ADMIN_PAGE_SIZE, search, event })}`,
    );
    redirectIfPastLastPage(BASE, page, ADMIN_PAGE_SIZE, result.total, { search, event });
  } catch (error) {
    unstable_rethrow(error);
    return (
      <TicketsLoadError
        title="Could not load issued certificates"
        message={error instanceof Error ? error.message : 'Try again.'}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/tickets-command/certificates" className="text-sm underline">Back to certificates</Link>
      <header className="space-y-1">
        <h1 className="text-[28px] font-semibold tracking-tight text-stone-900">Issued certificates</h1>
        <p className="text-[15px] text-stone-500">{result.total} {search || event ? 'matching' : 'issued'}</p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <EventFilter events={await eventOptions} />
        <form action={BASE} className="flex w-full max-w-md gap-2 sm:w-auto sm:flex-1">
          {event ? <input type="hidden" name="event" value={event} /> : null}
          <input name="search" defaultValue={search} maxLength={100} aria-label="Search by name, email or ID" placeholder="Name, email or ID" className="min-w-0 flex-1 rounded-md border border-stone-200 px-3 py-2 text-sm" />
          <button className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white">Search</button>
        </form>
      </div>
      {result.items.length === 0 ? (
        <p className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-stone-500">
          {search || event ? 'Nothing matches.' : 'No certificates issued yet.'}
        </p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200 bg-white">
          {result.items.map((certificate) => (
            <li key={certificate.certificateId} className="grid gap-1 px-4 py-3 text-[14px] sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="min-w-0 break-words">
                <p className="font-medium text-stone-900">{certificate.recipientName}</p>
                <p className="text-[13px] text-stone-500">
                  {certificate.editionName} · {certificate.categoryLabel}
                  {certificate.recipientEmail ? ` · ${certificate.recipientEmail}` : ''}
                  {certificate.status === 'revoked' ? ' · Revoked' : ''}
                  {certificate.emailStatus ? ` · ${EMAIL_STATUS_LABELS[certificate.emailStatus]}` : ''}
                </p>
              </div>
              <Link href={`/tickets-command/certificates/${certificate.certificateId}`} className="font-mono text-sm underline">
                {certificate.certificateId}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination basePath={BASE} page={page} limit={ADMIN_PAGE_SIZE} total={result.total} params={{ search: search || undefined, event }} />
    </div>
  );
}
