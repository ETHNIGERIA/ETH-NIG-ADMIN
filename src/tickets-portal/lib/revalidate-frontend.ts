import { getBuyerSite } from '@/tickets-portal/auth/server-config';

const TIMEOUT_MS = 5000;

/**
 * Asks the public site to drop its cached copy of `tag` so a dashboard edit shows
 * immediately. Never throws: the edit is already saved, and the public site's own
 * hourly cache expiry is the fallback. Returns whether the refresh was confirmed.
 */
export async function revalidateFrontend(tag: 'ticker' | 'schedule'): Promise<boolean> {
  const site = getBuyerSite();
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!site || !secret) {
    console.warn('[revalidate-frontend] BUYER_SITE_URL or REVALIDATE_SECRET is not set; skipping instant refresh.');
    return false;
  }
  try {
    const response = await fetch(`${new URL(site.url).origin}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tag }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) console.warn(`[revalidate-frontend] ${tag}: HTTP ${response.status}`);
    return response.ok;
  } catch (error) {
    console.warn(`[revalidate-frontend] ${tag}: ${error instanceof Error ? error.message : 'failed'}`);
    return false;
  }
}

export const STALE_NOTICE = 'Saved. The public site could not be refreshed instantly and will update within the hour.';
