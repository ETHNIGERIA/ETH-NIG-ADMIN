import Link from 'next/link';
import { TemplateForm } from '@/tickets-portal/components/certificates/TemplateForm';

export default function NewCertificateTemplatePage() {
  return (
    <div className="space-y-6">
      <Link href="/tickets-command/certificates" className="text-sm underline">Back to certificates</Link>
      <h1 className="text-[28px] font-semibold tracking-tight text-stone-900">New template</h1>
      <TemplateForm />
    </div>
  );
}
