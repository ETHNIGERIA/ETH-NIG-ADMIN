import { consoleField, consoleLabel } from './SectionHeader';

const STATUSES = [
  { value: 'all', label: 'All statuses' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
];

/** A plain form, so the browser downloads the file without any client code. */
export function RegistrationsExport({ eventId, failed }: { eventId: string; failed?: string }) {
  return (
    <div className="space-y-2">
      <form action={`/tickets-command/registration-exports/${eventId}`} className="flex flex-wrap items-end gap-3">
        <label className="block w-full sm:w-56">
          <span className={consoleLabel}>Export status</span>
          <select name="status" defaultValue="all" className={consoleField}>
            {STATUSES.map((status) => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white">
          Export CSV
        </button>
      </form>
      {failed ? (
        <p role="alert" className="text-sm text-red-700">
          The export failed{/^\d{3}$/.test(failed) ? ` (${failed})` : ''}. Nothing was downloaded; try again.
        </p>
      ) : null}
    </div>
  );
}
