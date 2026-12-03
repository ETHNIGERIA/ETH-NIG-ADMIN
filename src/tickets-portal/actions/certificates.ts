'use server';

import { revalidatePath } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { ticketsApiGet, ticketsApiPost } from '@/tickets-portal/lib/tickets-api.server';
import type { AttendeeFilters, BatchRow, Certificate, Recipient, RecipientPage } from '@/tickets-portal/types/certificates';

export type BatchInput = {
  templateId: string;
  eventId: string;
  category: string;
  sendEmail: boolean;
  recipients: Recipient[];
};

export type BatchState = { rows?: BatchRow[]; error?: string };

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

export async function issueBatchAction(input: BatchInput): Promise<BatchState> {
  try {
    const { rows } = await ticketsApiPost<{ rows: BatchRow[] }>('/admin/certificates/batch', {
      ...input,
      recipients: input.recipients.map(({ name, email, detail }) => ({
        name,
        email: email.trim() || undefined,
        detail: detail.trim() || undefined,
      })),
    });
    return { rows };
  } catch (error) {
    unstable_rethrow(error);
    const message = error instanceof Error ? error.message : 'Could not generate.';
    // A timeout can follow a successful write; repeating reuses what exists.
    return { error: `${message} Generating again is safe: nothing is issued twice.` };
  }
}

export async function loadRecipientsAction(
  source: string,
  eventId: string,
  page: number,
  filters: AttendeeFilters,
): Promise<{ result?: RecipientPage; error?: string }> {
  // Attendees have their own route, the only one that takes filters.
  const attendees = source === 'attendees';
  const query = new URLSearchParams({ eventId, page: String(page), ...(attendees ? filters : { source }) });
  const path = `/admin/certificates/recipients${attendees ? '/attendees' : ''}`;
  try {
    return { result: await ticketsApiGet<RecipientPage>(`${path}?${query}`) };
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : 'Could not load the list.' };
  }
}

export async function emailCertificateAction(certificateId: string): Promise<{ error?: string }> {
  try {
    await ticketsApiPost(`/admin/certificates/${encodeURIComponent(certificateId)}/email`, {});
  } catch (error) {
    unstable_rethrow(error);
    return { error: error instanceof Error ? error.message : 'Could not queue the email.' };
  }
  revalidatePath(`/tickets-command/certificates/${certificateId}`);
  return {};
}
