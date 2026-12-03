import { NextRequest, NextResponse } from 'next/server';
import { TICKETS_SESSION_COOKIE } from '@/tickets-portal/auth/constants';
import { getTicketsApiBaseUrl } from '@/tickets-portal/auth/server-config';

const MAX_REQUEST_BYTES = 3 * 1024 * 1024 + 64 * 1024; // image limit plus form fields

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/** Forwards the template upload with the admin's token; the API authorises it. */
export async function POST(req: NextRequest) {
  const token = req.cookies.get(TICKETS_SESSION_COOKIE)?.value;
  if (!token) return fail('Your session has ended. Sign in again.', 401);
  if (Number(req.headers.get('content-length') ?? 0) > MAX_REQUEST_BYTES)
    return fail('The image must be 3 MB or smaller.', 413);
  try {
    const response = await fetch(
      `${getTicketsApiBaseUrl()}/admin/certificate-templates`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: await req.formData(),
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = body?.error?.message ?? body?.message;
      return fail(
        Array.isArray(message) ? message.join(', ') : message || 'Upload failed.',
        response.status,
      );
    }
    return NextResponse.json({ id: body?.data?._id }, { status: 201 });
  } catch (error) {
    console.error('[certificate template upload]', error);
    return fail('Could not reach the tickets API. Check the template list before retrying.', 502);
  }
}
