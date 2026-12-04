import { NextRequest, NextResponse } from 'next/server';
import { TICKETS_LOGIN_PATH, TICKETS_SESSION_COOKIE } from '@/tickets-portal/auth/constants';
import { getTicketsApiBaseUrl } from '@/tickets-portal/auth/server-config';
import { eventConsoleHref } from '@/tickets-portal/lib/event-console';
import { isObjectId } from '@/tickets-portal/lib/is-object-id';

/** Covers the whole transfer, not only the first byte. */
const TIMEOUT_MS = 5 * 60 * 1000;

/** Relative, so it stays on the public host behind a proxy. */
const goTo = (location: string) =>
  new NextResponse(null, { status: 303, headers: { Location: location } });

/** The export is a plain form, so a failure returns to the page, not to JSON. */
const failed = (eventId: string, status: number) =>
  goTo(
    status === 401
      ? TICKETS_LOGIN_PATH
      : `${eventConsoleHref(eventId, 'registrations')}?exportFailed=${status}`,
  );

/** Streams the registrations CSV using the session token; the API authorises it. */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const token = req.cookies.get(TICKETS_SESSION_COOKIE)?.value;
  if (!token) return goTo(TICKETS_LOGIN_PATH);
  if (!isObjectId(eventId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const query = new URLSearchParams({ status: req.nextUrl.searchParams.get('status') || 'all' });
  // Left out when it filters nothing, so a plain export needs no newer API.
  const payment = req.nextUrl.searchParams.get('payment');
  if (payment && payment !== 'all') query.set('payment', payment);
  try {
    const response = await fetch(
      `${getTicketsApiBaseUrl()}/admin/events/${eventId}/registrations-export?${query}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) return failed(eventId, response.status);
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    for (const name of ['content-type', 'content-disposition']) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new NextResponse(response.body, { headers });
  } catch (error) {
    console.error('[registrations export]', error);
    return failed(eventId, 502);
  }
}
