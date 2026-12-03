import { NextRequest, NextResponse } from 'next/server';
import { TICKETS_LOGIN_PATH, TICKETS_SESSION_COOKIE } from '@/tickets-portal/auth/constants';
import { getTicketsApiBaseUrl } from '@/tickets-portal/auth/server-config';

const FILES = ['pdf', 'qr.png'];
const CERTIFICATE_ID = /^[A-Za-z0-9-]{12,14}$/;

/** Relative, so it stays on the public host behind a proxy. */
const goTo = (location: string) =>
  new NextResponse(null, { status: 303, headers: { Location: location } });

/** The buttons are plain links, so a failure returns to a page, not to JSON. */
const failed = (certificateId: string, status: number) =>
  goTo(
    status === 401
      ? TICKETS_LOGIN_PATH
      : `/tickets-command/certificates/${certificateId}?downloadFailed=${status}`,
  );

/** Streams an admin-only certificate file using the session token. */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ certificateId: string; file: string }> },
) {
  const { certificateId, file } = await params;
  const token = req.cookies.get(TICKETS_SESSION_COOKIE)?.value;
  if (!token) return goTo(TICKETS_LOGIN_PATH);
  if (!FILES.includes(file) || !CERTIFICATE_ID.test(certificateId))
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    const response = await fetch(
      `${getTicketsApiBaseUrl()}/admin/certificates/${encodeURIComponent(certificateId)}/${file}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      },
    );
    if (!response.ok) return failed(certificateId, response.status);
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    for (const name of ['content-type', 'content-disposition']) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new NextResponse(response.body, { headers });
  } catch (error) {
    console.error('[certificate download]', error);
    return failed(certificateId, 502);
  }
}
