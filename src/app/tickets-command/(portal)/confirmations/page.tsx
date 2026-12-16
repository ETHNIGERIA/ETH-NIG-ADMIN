import { unstable_rethrow } from 'next/navigation';
import { ticketsApiGet } from '@/tickets-portal/lib/tickets-api.server';
import { Pagination } from '@/tickets-portal/components/ui/Pagination';
import type { Paginated } from '@/tickets-portal/types/admin-events';
import { RetryButton } from './RetryButton';

type Job = {
  _id: string;
  status: string;
  attempts: number;
  lastError?: string;
  payload?: { email?: string; name?: string; eventName?: string };
};
type Stuck = { _id: string; email: string; name?: string; quantity: number };

const BASE = '/tickets-command/confirmations';
const LIMIT = 20;
const cell = 'px-4 py-3 text-left align-top text-[14px] text-stone-700';
const table = 'w-full min-w-[640px] divide-y divide-stone-100';
const wrap = 'overflow-x-auto rounded-lg border border-stone-200 bg-white';

const pageNumber = (value?: string) => Math.max(1, parseInt(value ?? '1', 10) || 1);

export default async function ConfirmationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; stuck?: string }>;
}) {
  const sp = await searchParams;
  const page = pageNumber(sp.page);
  const stuckPage = pageNumber(sp.stuck);

  let jobs: Paginated<Job>;
  let stuck: Paginated<Stuck>;
  try {
    [jobs, stuck] = await Promise.all([
      ticketsApiGet<Paginated<Job>>(`/admin/confirmations?page=${page}&limit=${LIMIT}`),
      ticketsApiGet<Paginated<Stuck>>(
        `/admin/confirmations/stuck-registrations?page=${stuckPage}&limit=${LIMIT}`,
      ),
    ]);
  } catch (e) {
    // An expired session redirects by throwing; let that through.
    unstable_rethrow(e);
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-5 text-red-900">
        {e instanceof Error ? e.message : 'Could not load ticket emails.'}
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-[28px] font-semibold tracking-tight text-stone-900">Ticket emails</h1>
        <p className="text-[15px] text-stone-500">
          {jobs.total} failed or unconfirmed · {stuck.total} waiting for tickets
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Failed or unconfirmed emails</h2>
        <div className={wrap}>
          <table className={table}>
            <thead>
              <tr>
                <th className={cell}>Buyer</th>
                <th className={cell}>Event</th>
                <th className={cell}>Problem</th>
                <th className={cell}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {jobs.data.length === 0 && (
                <tr>
                  <td colSpan={4} className={cell}>
                    Nothing to retry.
                  </td>
                </tr>
              )}
              {jobs.data.map((job) => (
                <tr key={job._id}>
                  <td className={cell}>
                    {job.payload?.name}
                    <div className="text-stone-500">{job.payload?.email}</div>
                  </td>
                  <td className={cell}>{job.payload?.eventName}</td>
                  <td className={cell}>
                    {job.status.replace(/_/g, ' ')} after {job.attempts}
                    <div className="text-[13px] text-stone-500">{job.lastError}</div>
                  </td>
                  <td className={cell}>
                    {job.status === 'retryable_failed' ? (
                      'Retrying automatically'
                    ) : (
                      <RetryButton jobId={job._id} unknown={job.status === 'outcome_unknown'} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          basePath={BASE}
          page={page}
          limit={LIMIT}
          total={jobs.total}
          params={{ stuck: stuckPage > 1 ? String(stuckPage) : undefined }}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Confirmed, still waiting for tickets</h2>
        <div className={wrap}>
          <table className={table}>
            <tbody className="divide-y divide-stone-100">
              {stuck.data.length === 0 && (
                <tr>
                  <td className={cell}>Nobody is waiting.</td>
                </tr>
              )}
              {stuck.data.map((row) => (
                <tr key={row._id}>
                  <td className={cell}>{row.name}</td>
                  <td className={cell}>{row.email}</td>
                  <td className={cell}>{row.quantity} ticket(s)</td>
                  <td className={`${cell} font-mono text-[12px]`}>{row._id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(stuckPage > 1 || stuck.total > LIMIT) && (
          <nav className="flex gap-4 text-[14px]">
            {stuckPage > 1 && <a href={`${BASE}?page=${page}&stuck=${stuckPage - 1}`}>Previous</a>}
            {stuckPage * LIMIT < stuck.total && <a href={`${BASE}?page=${page}&stuck=${stuckPage + 1}`}>Next</a>}
          </nav>
        )}
      </section>
    </div>
  );
}
