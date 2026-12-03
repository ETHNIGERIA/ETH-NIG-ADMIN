'use server';

import { redirect, unstable_rethrow } from 'next/navigation';
import { ticketsApiPost } from '@/tickets-portal/lib/tickets-api.server';
import type { Certificate } from '@/tickets-portal/types/certificates';

export type IssueState = {
  error?: string;
  /** Set when this recipient already holds one, so nothing new was issued. */
  existing?: Certificate;
};

export async function issueCertificateAction(
  _previous: IssueState,
  form: FormData,
): Promise<IssueState> {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  let certificateId: string;
  try {
    const result = await ticketsApiPost<{ created: boolean; certificate: Certificate }>(
      '/admin/certificates',
      {
        templateId: text('templateId'),
        eventId: text('eventId'),
        category: text('category'),
        recipientName: text('recipientName'),
        recipientEmail: text('recipientEmail') || undefined,
        detail: text('detail') || undefined,
      },
    );
    if (!result.created) return { existing: result.certificate };
    certificateId = result.certificate.certificateId;
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : 'Could not issue the certificate.' };
  }
  redirect(`/tickets-command/certificates/${certificateId}`);
}
