import Link from 'next/link';
import { redirect, unstable_rethrow } from 'next/navigation';
import { BulkForm } from '@/tickets-portal/components/certificates/BulkForm';
import { TemplateSummary } from '@/tickets-portal/components/certificates/TemplateSummary';
import { TicketsLoadError } from '@/tickets-portal/components/TicketsLoadError';
import { isObjectId } from '@/tickets-portal/lib/is-object-id';
import { ticketsApiGet } from '@/tickets-portal/lib/tickets-api.server';
import type { CertificateTemplate } from '@/tickets-portal/types/certificates';

export default async function BulkCertificatesPage({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template: id } = await searchParams;
  if (!id || !isObjectId(id)) redirect('/tickets-command/certificates');
  let template: CertificateTemplate;
  try {
    template = await ticketsApiGet<CertificateTemplate>(`/admin/certificate-templates/${id}`);
  } catch (error) {
    unstable_rethrow(error);
    return (
      <TicketsLoadError
        title="Could not load the template"
        message={error instanceof Error ? error.message : 'Try again.'}
      />
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/tickets-command/certificates" className="text-sm underline">Back to certificates</Link>
      <header className="space-y-1">
        <h1 className="text-[28px] font-semibold tracking-tight text-stone-900">Generate certificates</h1>
      </header>
      <TemplateSummary template={template} />
      <BulkForm
        key={template._id}
        templateId={template._id}
        templateCategory={template.category}
        detailText={template.detailText}
      />
    </div>
  );
}
