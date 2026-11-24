'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { ATTRIBUTION, ENROLMENT, PROGRESS, nextStep, type ReferralSummary } from '@/domain/referrals';
import { LEVEL_LABEL } from '@/lib/format';
import { Button } from '../ui/button';
import { EmptyState, ScrollTable, StatusPill } from '../ui/data';
import { TextField } from '../ui/form';
import { ActionFeedback } from './feedback';

const VIEWS = [
  { id: 'ack', label: 'Needs acknowledgment' },
  { id: 'progress', label: 'In progress' },
  { id: 'reported', label: 'Outcome reported' },
  { id: 'closed', label: 'Closed' },
  { id: 'all', label: 'All' },
] as const;
type View = (typeof VIEWS)[number]['id'];

function inView(r: ReferralSummary, v: View) {
  const closed =
    ['cancelled', 'not_attributed', 'attribution_expired'].includes(r.attributionStatus) ||
    ['confirmed_eligible', 'not_eligible'].includes(r.enrolmentStatus);
  switch (v) {
    case 'ack':
      return ['awaiting_acknowledgment', 'acknowledgment_overdue'].includes(r.attributionStatus);
    case 'closed':
      return closed;
    case 'reported':
      return !closed && r.enrolmentStatus !== 'not_reported';
    case 'progress':
      return (
        !closed &&
        r.enrolmentStatus === 'not_reported' &&
        ['accepted', 'disputed_preexisting'].includes(r.attributionStatus)
      );
    default:
      return true;
  }
}

export function SchoolQueue({
  institutionId,
  referrals,
}: {
  institutionId: string;
  referrals: ReferralSummary[];
}) {
  const router = useRouter();
  const [view, setView] = useState<View>(referrals.some((r) => inView(r, 'ack')) ? 'ack' : 'all');
  const [notFoundCode, setNotFoundCode] = useState(false);
  const lookup = useAction();
  const shown = referrals.filter((r) => inView(r, view));
  return (
    <div className="grid gap-6">
      <form
        className="grid gap-3 rounded-[18px] border border-line bg-soft/50 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          setNotFoundCode(false);
          const code = String(new FormData(e.currentTarget).get('code') ?? '');
          const r = await lookup.run(() =>
            callApi<{ referralId: string | null }>(`school/${institutionId}/pass-lookup`, { body: { code } }),
          );
          if (r?.referralId) router.push(`/school/${institutionId}/referrals/${r.referralId}`);
          else if (r) setNotFoundCode(true);
        }}
      >
        <TextField
          label="Check a visitor's pass code"
          name="code"
          required
          minLength={6}
          maxLength={20}
          autoComplete="off"
          placeholder="SCR-XXXX-XXXX"
          hint="Matches only introductions sent to your school. Each check is recorded."
        />
        <Button type="submit" disabled={lookup.busy}>
          {lookup.busy ? 'Checking…' : 'Find introduction'}
        </Button>
        <div className="sm:col-span-2">
          <ActionFeedback failure={lookup.failure} />
          {notFoundCode && (
            <p role="status" className="text-sm font-bold text-warn-ink">
              No introduction in your school matches that code.
            </p>
          )}
        </div>
      </form>

      <div
        role="group"
        aria-label="Filter introductions"
        className="relative -mx-1 flex gap-1 overflow-x-auto border-b border-line px-1"
      >
        {VIEWS.map((v) => {
          const count = referrals.filter((r) => inView(r, v.id)).length;
          return (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 px-3 text-sm font-bold whitespace-nowrap ${view === v.id ? 'text-teal-dark shadow-[inset_0_-3px_0_var(--color-teal)]' : 'text-muted hover:text-ink'}`}
            >
              {v.label} <span className="rounded-full bg-soft px-2 text-xs text-teal-dark">{count}</span>
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <EmptyState title={referrals.length === 0 ? 'No introductions yet' : 'Nothing in this view'}>
          {referrals.length === 0
            ? 'Families who choose Contact through Scour on your profile appear here.'
            : 'Choose another filter to see other introductions.'}
        </EmptyState>
      ) : (
        <ScrollTable caption="Introductions to your school">
          <thead>
            <tr>
              <th scope="col">Learner and programme</th>
              <th scope="col">Received</th>
              <th scope="col">Status</th>
              <th scope="col">Next step</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/school/${institutionId}/referrals/${r.id}`}
                    className="font-bold text-teal-dark underline"
                  >
                    {r.learner.givenName ?? 'Learner (details removed)'}
                  </Link>
                  <span className="block text-xs text-muted">
                    {r.offering.programme} ({LEVEL_LABEL[r.offering.level] ?? r.offering.level}) ·{' '}
                    {r.intake.label}
                  </span>
                </td>
                <td className="whitespace-nowrap">{r.createdAt.slice(0, 10)}</td>
                <td>
                  <span className="flex flex-wrap gap-1">
                    <StatusPill map={ATTRIBUTION} value={r.attributionStatus} />
                    <StatusPill map={PROGRESS} value={r.progress} />
                    <StatusPill map={ENROLMENT} value={r.enrolmentStatus} />
                  </span>
                </td>
                <td className="text-xs">{nextStep(r, 'school') ?? 'Nothing pending'}</td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
      )}
    </div>
  );
}
