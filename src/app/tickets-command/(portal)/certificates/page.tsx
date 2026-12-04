import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { TicketsLoadError } from '@/tickets-portal/components/TicketsLoadError';
import { Pagination } from '@/tickets-portal/components/ui/Pagination';
import { ADMIN_PAGE_SIZE, parseListParams, redirectIfPastLastPage } from '@/tickets-portal/lib/list-params';
import { ticketsApiGet } from '@/tickets-portal/lib/tickets-api.server';
import { categoryLabel, type CertificateTemplatePage } from '@/tickets-portal/types/certificates';

const BASE = '/tickets-command/certificates';

export default async function CertificatesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = parseListParams(await searchParams, []);
  let result: CertificateTemplatePage;
  try {
    result = await ticketsApiGet<CertificateTemplatePage>(
      `/admin/certificate-templates?page=${page}&limit=${ADMIN_PAGE_SIZE}`,
    );
    redirectIfPastLastPage(BASE, page, ADMIN_PAGE_SIZE, result.total);
  } catch (error) {
    unstable_rethrow(error);
    return (
      <TicketsLoadError
        title="Could not load certificates"
        message={error instanceof Error ? error.message : 'Try again.'}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <header className="space-y-1">
          <h1 className="text-[28px] font-semibold tracking-tight text-stone-900">Certificates</h1>
          <p className="text-[15px] text-stone-500">Choose a template to issue a certificate.</p>
        </header>
        <div className="flex flex-wrap gap-3">
          <Link href={`${BASE}/issued`} className="rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-900">
            Issued certificates
          </Link>
          <Link href={`${BASE}/templates/new`} className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white">
            New template
          </Link>
        </div>
      </div>
      {result.items.length === 0 ? (
        <p className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-stone-500">
          No templates yet.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {result.items.map((template) => (
            <li key={template._id} className="overflow-hidden rounded-lg border border-stone-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- stored design, shown as uploaded */}
              <img src={template.imageUrl} alt="" className="aspect-[4/3] w-full bg-stone-100 object-contain" />
              <div className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-stone-900">{template.name}</p>
                  <p className="truncate text-[12px] text-stone-500">{categoryLabel(template.category) ?? 'No type set'}</p>
                </div>
                <div className="flex shrink-0 gap-3 text-sm">
                  <Link href={`${BASE}/issue?template=${template._id}`} className="underline">
                    Issue one
                  </Link>
                  <Link href={`${BASE}/bulk?template=${template._id}`} className="underline">
                    Bulk
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination basePath={BASE} page={page} limit={ADMIN_PAGE_SIZE} total={result.total} />
    </div>
  );
}
