import Link from 'next/link';
import { categoryLabel, type CertificateTemplate } from '@/tickets-portal/types/certificates';

/** The design picked on the certificates page, so the choice stays visible. */
export function TemplateSummary({ template }: { template: CertificateTemplate }) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-stone-200 bg-white p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- stored design, shown as uploaded */}
      <img src={template.imageUrl} alt={`${template.name} design`} className="h-20 w-28 shrink-0 rounded bg-stone-100 object-contain" />
      <div className="min-w-0">
        <p className="truncate text-[14px] font-medium text-stone-900">{template.name}</p>
        <p className="text-[13px] text-stone-500">{categoryLabel(template.category) ?? 'No certificate type set'}</p>
        <Link href="/tickets-command/certificates" className="text-[13px] underline">
          Change template
        </Link>
      </div>
    </div>
  );
}
