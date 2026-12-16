'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { ticketsApiPost } from '@/tickets-portal/lib/tickets-api.server';
import { isObjectId } from '@/tickets-portal/lib/is-object-id';

export type RetryState = { error?: string } | undefined;

export async function retryConfirmationAction(
  _prev: RetryState,
  formData: FormData,
): Promise<RetryState> {
  const id = String(formData.get('jobId') ?? '');
  if (!isObjectId(id)) return { error: 'Missing job.' };
  try {
    await ticketsApiPost(`/admin/confirmations/${id}/retry`, {
      acknowledgeDuplicateRisk: formData.get('acknowledge') === 'true',
    });
  } catch (error) {
    unstable_rethrow(error);
    // The job may have changed under us, so show its current state.
    revalidatePath('/tickets-command/confirmations');
    return { error: error instanceof Error ? error.message : 'Could not retry.' };
  }
  revalidatePath('/tickets-command/confirmations');
  return undefined;
}
