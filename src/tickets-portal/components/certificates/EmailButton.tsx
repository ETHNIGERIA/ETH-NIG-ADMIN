'use client';

import { useState, useTransition } from 'react';
import { emailCertificateAction } from '@/tickets-portal/actions/certificates';

export function EmailButton({ certificateId, again }: { certificateId: string; again: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    const question = again
      ? 'Send this certificate again? The recipient may already have it.'
      : 'Email this certificate to the recipient?';
    if (!window.confirm(question)) return;
    startTransition(async () => {
      try {
        setError((await emailCertificateAction(certificateId)).error ?? null);
      } catch (cause) {
        console.error('[certificate email]', cause);
        setError('The request failed. Reload the page to see whether it was queued.');
      }
    });
  }

  return (
    <>
      <button type="button" onClick={send} disabled={pending} className="rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-900 disabled:opacity-50">
        {pending ? 'Queuing…' : again ? 'Send email again' : 'Send email'}
      </button>
      {error ? <p role="alert" className="w-full text-sm text-red-700">{error}</p> : null}
    </>
  );
}
