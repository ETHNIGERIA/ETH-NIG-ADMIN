import { formFieldClass, formLabelClass } from '@/tickets-portal/components/ui/FormModal';
import { CERTIFICATE_CATEGORIES } from '@/tickets-portal/types/certificates';

/** Starts empty on purpose: a preselected type gets submitted by mistake. */
export function CategorySelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className={formLabelClass}>Certificate type</span>
      <select name="category" required value={value} onChange={(e) => onChange(e.target.value)} className={formFieldClass}>
        <option value="" disabled>Choose a type</option>
        {CERTIFICATE_CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
      </select>
    </label>
  );
}
