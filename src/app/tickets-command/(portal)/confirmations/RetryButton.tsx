'use client';

import { useActionState } from 'react';
import { retryConfirmationAction } from '@/tickets-portal/actions/confirmations';

export function RetryButton({ jobId, unknown }: { jobId: string; unknown: boolean }) {
  const [state, action, pending] = useActionState(retryConfirmationAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="acknowledge" value={String(unknown)} />
      <button
        className="rounded-md border border-stone-300 px-3 py-1.5 text-[13px] font-medium hover:bg-stone-50 disabled:opacity-50"
        disabled={pending}
      >
        {pending ? 'Retrying…' : unknown ? 'Send again (may duplicate)' : 'Send again'}
      </button>
      {state?.error && (
        <p role="alert" className="mt-1 text-[12px] text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
