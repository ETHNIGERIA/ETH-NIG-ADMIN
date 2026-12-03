import { NextRequest, NextResponse } from 'next/server';
import { TICKETS_SESSION_COOKIE } from '@/tickets-portal/auth/constants';
import { getTicketsApiBaseUrl } from '@/tickets-portal/auth/server-config';

const MAX_REQUEST_BYTES = 3 * 1024 * 1024 + 64 * 1024; // image limit plus form fields

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/** Reads the body, stopping at the limit; Content-Length can be absent or wrong. */
async function readLimited(req: NextRequest) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_REQUEST_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/** Forwards the template upload with the admin's token; the API authorises it. */
export async function POST(req: NextRequest) {
  const token = req.cookies.get(TICKETS_SESSION_COOKIE)?.value;
  if (!token) return fail('Your session has ended. Sign in again.', 401);
  try {
    const body = await readLimited(req);
    if (!body) return fail('The image must be 3 MB or smaller.', 413);
    const response = await fetch(
      `${getTicketsApiBaseUrl()}/admin/certificate-templates`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': req.headers.get('content-type') ?? '',
        },
        body,
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      },
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = result?.error?.message ?? result?.message;
      return fail(
        Array.isArray(message) ? message.join(', ') : message || 'Upload failed.',
        response.status,
      );
    }
    return NextResponse.json({ id: result?.data?._id }, { status: 201 });
  } catch (error) {
    console.error('[certificate template upload]', error);
    return fail('Could not reach the tickets API. Check the template list before retrying.', 502);
  }
}
