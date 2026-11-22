'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { deleteScheduleAction } from '@/tickets-portal/actions/schedule';
import { ConfirmDialog } from '@/tickets-portal/components/ui/ConfirmDialog';

export function DeleteScheduleItemButton({ eventId, id, title, returnTo }: { eventId: string; id: string; title: string; returnTo: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  const confirm = () => start(async () => {
    const result = await deleteScheduleAction(eventId, id);
    if (result.error) { setError(result.error); setOpen(false); return; }
    router.push(`${returnTo}?deleted=1`);
  });

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" />Delete item</button>
      {error ? <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p> : null}
      <ConfirmDialog isOpen={open} variant="danger" title="Delete schedule item" description={`“${title}” will be removed from the public schedule.`}
        confirmLabel="Delete" isLoading={pending} onClose={() => setOpen(false)} onConfirm={confirm} />
    </div>
  );
}
