'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Loader2, Mail, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import {
  deleteCollabApplicationAction,
  updateCollabApplicationStatusAction,
} from '@/tickets-portal/actions/collab-applications';
import {
  COLLAB_APPLICATION_STATUSES,
  type CollabApplicationKind,
  type CollabApplicationStatus,
  type SpeakerApplication,
  type SponsorApplication,
} from '@/tickets-portal/types/admin-collab-applications';
import { useToast } from '@/tickets-portal/components/ui/ToastProvider';
import { StatusFilter } from '@/tickets-portal/components/ui/StatusFilter';
import { EventFilter, type EventOption } from '@/tickets-portal/components/ui/EventFilter';
import { ModalShell } from '@/tickets-portal/components/ui/ModalShell';
import { TableCard, tableTd as td, tableTh as th } from '@/tickets-portal/components/ui/TableCard';
import { RowCheckbox, SelectAllCheckbox, useRowSelection } from '@/tickets-portal/components/ui/RowSelection';
import { MessageComposer } from '@/tickets-portal/components/messages/MessageComposer';
import { MessageHistory } from '@/tickets-portal/components/messages/MessageHistory';
import { MessageButton, useMessageSentToast } from '@/tickets-portal/components/messages/MessageButton';

const STATUS_STYLES: Record<CollabApplicationStatus, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-700',
  contacted: 'border-blue-200 bg-blue-50 text-blue-700',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  rejected: 'border-red-200 bg-red-50 text-red-700',
};

function StatusBadge({ status }: { status: CollabApplicationStatus }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        STATUS_STYLES[status] ?? 'border-stone-200 bg-stone-100 text-stone-600',
      )}
    >
      {status}
    </span>
  );
}

function formatDate(value?: string) {
  return value
    ? new Date(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
}

type AnyCollab = SponsorApplication | SpeakerApplication;

/** `events`: omitted hides the event filter; null means the event list failed to load. */
type Props = { total: number; filtered: boolean; events?: EventOption[] | null } & (
  | { kind: 'sponsor'; items: SponsorApplication[] }
  | { kind: 'speaker'; items: SpeakerApplication[] }
);

function primaryLabel(kind: CollabApplicationKind, item: AnyCollab) {
  return kind === 'sponsor' ? (item as SponsorApplication).companyName : item.fullName;
}

function secondaryLabel(kind: CollabApplicationKind, item: AnyCollab) {
  if (kind === 'sponsor') return `${item.fullName} · ${item.email}`;
  const s = item as SpeakerApplication;
  return [s.role, s.company].filter(Boolean).join(' at ') || item.email;
}

function detailLabel(kind: CollabApplicationKind, item: AnyCollab) {
  if (kind === 'sponsor') return (item as SponsorApplication).sponsorType || '—';
  return (item as SpeakerApplication).topicTitle || '—';
}

export function CollabApplicationsManager(props: Props) {
  const { kind, total, filtered, events } = props;
  const items: AnyCollab[] = props.items;
  const router = useRouter();
  const toast = useToast();
  const [selected, setSelected] = useState<AnyCollab | null>(null);
  const [messageTarget, setMessageTarget] = useState<AnyCollab | null>(null);
  const selection = useRowSelection(items.map((x) => x._id));
  const sentToast = useMessageSentToast();

  const noun = kind === 'sponsor' ? 'sponsor application' : 'speaker application';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-500">
          {total} {total === 1 ? noun : `${noun}s`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {selection.selected.length > 0 ? (
            <MessageButton targetType={kind} ids={selection.selected} onSent={selection.clear}>
              Message selected ({selection.selected.length})
            </MessageButton>
          ) : null}
          {events !== undefined ? <EventFilter events={events} /> : null}
          <StatusFilter statuses={COLLAB_APPLICATION_STATUSES} />
        </div>
      </div>

      <TableCard
        isEmpty={items.length === 0}
        empty={
          <p className="px-4 py-12 text-center text-sm text-stone-500">
            {filtered ? 'No applications match this filter.' : 'No applications yet.'}
          </p>
        }
        minWidth="min-w-[720px]"
        head={
          <>
            <th className={clsx(th, 'w-10')}>
              <SelectAllCheckbox
                checked={selection.allSelected}
                indeterminate={selection.someSelected}
                disabled={items.length === 0}
                onChange={selection.toggleAll}
              />
            </th>
            <th className={th}>{kind === 'sponsor' ? 'Company' : 'Speaker'}</th>
            <th className={th}>{kind === 'sponsor' ? 'Type' : 'Topic'}</th>
            <th className={th}>Event</th>
            <th className={th}>Submitted</th>
            <th className={th}>Status</th>
            <th className={clsx(th, 'w-8')} />
          </>
        }
      >
        {items.map((item) => (
          <tr
            key={item._id}
            onClick={() => setSelected(item)}
            className="cursor-pointer transition-colors hover:bg-stone-50/70"
          >
            {/* The row opens the detail; the checkbox cell must not. */}
            <td className={clsx(td, 'w-10')} onClick={(e) => e.stopPropagation()}>
              <RowCheckbox
                label={`Select ${primaryLabel(kind, item)}`}
                checked={selection.isSelected(item._id)}
                onChange={() => selection.toggle(item._id)}
              />
            </td>
            <td className={td}>
              <p className="font-medium text-stone-900">{primaryLabel(kind, item)}</p>
              <p className="text-xs text-stone-500">{secondaryLabel(kind, item)}</p>
            </td>
            <td className={clsx(td, 'max-w-xs')}>
              <p className="line-clamp-1 capitalize text-stone-600">{detailLabel(kind, item)}</p>
            </td>
            <td className={clsx(td, 'text-xs text-stone-500')}>{item.eventSlug || '—'}</td>
            <td className={clsx(td, 'whitespace-nowrap text-xs text-stone-500')}>
              {formatDate(item.createdAt)}
            </td>
            <td className={clsx(td, 'whitespace-nowrap')}>
              <StatusBadge status={item.status} />
            </td>
            <td className={clsx(td, 'text-right text-stone-300')}>
              <ChevronRight className="h-4 w-4" />
            </td>
          </tr>
        ))}
      </TableCard>

      {selected && (
        <DetailModal
          kind={kind}
          application={selected}
          onClose={() => setSelected(null)}
          onDone={(title, message) => {
            setSelected(null);
            toast.success(title, message);
            router.refresh();
          }}
          onError={(title, message) => toast.error(title, message)}
          onMessage={() => {
            // One dialog at a time: the composer replaces the detail.
            setMessageTarget(selected);
            setSelected(null);
          }}
        />
      )}

      {messageTarget && (
        <MessageComposer
          targetType={kind}
          ids={[messageTarget._id]}
          recipientLabel={primaryLabel(kind, messageTarget)}
          onClose={() => setMessageTarget(null)}
          onSent={(res) => {
            setMessageTarget(null);
            sentToast(res);
          }}
        />
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div>
      <dt className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">{label}</dt>
      <dd className="whitespace-pre-wrap break-words leading-relaxed text-stone-700">{value}</dd>
    </div>
  );
}

function ExternalLink({ href }: { href?: string }) {
  if (!href) return null;
  const safe = /^https?:\/\//i.test(href) ? href : null;
  return safe ? (
    <a href={safe} target="_blank" rel="noopener noreferrer" className="text-stone-900 underline">
      {href}
    </a>
  ) : (
    <>{href}</>
  );
}

function DetailModal({
  kind,
  application,
  onClose,
  onDone,
  onError,
  onMessage,
}: {
  kind: CollabApplicationKind;
  application: AnyCollab;
  onClose: () => void;
  onDone: (title: string, message: string) => void;
  onError: (title: string, message: string) => void;
  onMessage: () => void;
}) {
  const [status, setStatus] = useState<CollabApplicationStatus>(application.status);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmApprove, setConfirmApprove] = useState(false);
  // Moving to approved emails the applicant (server side), so it needs an explicit confirm.
  const approving = status === 'approved' && application.status !== 'approved';
  const [isPending, startTransition] = useTransition();
  const title = primaryLabel(kind, application);

  const save = () =>
    startTransition(async () => {
      const res = await updateCollabApplicationStatusAction(kind, application._id, status);
      if (res.error) onError('Could not update status', res.error);
      // The server queues the email only if this save made the transition, so point to the history.
      else if (approving) onDone('Application approved', 'The acceptance email is listed in its message history.');
      else onDone('Status updated', `${title} is now "${status}".`);
    });

  const remove = () =>
    startTransition(async () => {
      const res = await deleteCollabApplicationAction(kind, application._id);
      if (res.error) {
        setConfirmDelete(false);
        onError('Could not delete application', res.error);
      } else {
        onDone('Application deleted', `${title} was removed.`);
      }
    });

  const sponsor = kind === 'sponsor' ? (application as SponsorApplication) : null;
  const speaker = kind === 'speaker' ? (application as SpeakerApplication) : null;

  return (
    <ModalShell onClose={onClose} label={title} isBusy={isPending} size="xl">
      <h2 className="pr-8 text-lg font-bold tracking-tight text-stone-900">{title}</h2>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-stone-500">
        <span>{application.email}</span>
        {application.phone ? <span>{application.phone}</span> : null}
        <span>Submitted {formatDate(application.createdAt)}</span>
      </div>
      <button
        type="button"
        onClick={onMessage}
        disabled={isPending}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
      >
        <Mail className="h-3.5 w-3.5" />
        Message
      </button>

      <dl className="mt-5 space-y-4 text-sm">
        <Field label="Event" value={application.eventSlug} />
        {sponsor && (
          <>
            <Field label="Contact" value={sponsor.fullName} />
            <Field label="Website" value={sponsor.website ? <ExternalLink href={sponsor.website} /> : undefined} />
            <Field label="Sponsor type" value={sponsor.sponsorType} />
            <Field label="Section" value={sponsor.section} />
            <Field label="Budget" value={sponsor.budget} />
            <Field label="Interest" value={sponsor.interest} />
            <Field label="Objective" value={sponsor.objective} />
            <Field label="Notes" value={sponsor.notes} />
          </>
        )}
        {speaker && (
          <>
            <Field label="Role" value={[speaker.role, speaker.company].filter(Boolean).join(' at ')} />
            <Field
              label="X (Twitter)"
              value={speaker.twitterUrl ? <ExternalLink href={speaker.twitterUrl} /> : undefined}
            />
            <Field
              label="LinkedIn"
              value={speaker.linkedinUrl ? <ExternalLink href={speaker.linkedinUrl} /> : undefined}
            />
            <Field label="Topic" value={speaker.topicTitle} />
            <Field label="Track" value={speaker.topicTrack} />
            <Field label="Format" value={speaker.speakingFormat} />
            <Field label="Bio" value={speaker.bio} />
            <Field label="Audience takeaway" value={speaker.audienceTakeaway} />
            <Field label="Prior talks" value={speaker.priorTalks} />
            <Field label="Availability" value={speaker.availability} />
          </>
        )}
      </dl>

      <div className="mt-5">
        <MessageHistory targetType={kind} targetId={application._id} defaultOpen />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-100 pt-4">
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-600">Delete this application?</span>
            <button
              type="button"
              onClick={remove}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={isPending}
              className="rounded-lg px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={isPending || confirmApprove}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        )}

        {confirmApprove ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-600">
              Approving emails an acceptance confirmation to {application.email}.
            </span>
            <button
              type="button"
              onClick={save}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Approve and send email
            </button>
            <button
              type="button"
              onClick={() => setConfirmApprove(false)}
              disabled={isPending}
              className="rounded-lg px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CollabApplicationStatus)}
              disabled={isPending}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm capitalize text-stone-800 outline-none focus:border-stone-400"
            >
              {COLLAB_APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={approving ? () => setConfirmApprove(true) : save}
              disabled={isPending || confirmDelete || status === application.status}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
            >
              {isPending && !confirmDelete && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save status
            </button>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
