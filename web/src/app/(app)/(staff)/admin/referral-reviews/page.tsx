import type { Metadata } from 'next';
import Link from 'next/link';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { EmptyState, ScrollTable, StatusPill } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { SweepButton } from '@/components/staff-referrals/review-actions';
import { dateTime } from '@/components/staff-referrals/referral-record';
import { requireStaff } from '@/server/auth/staff';
import { ATTRIBUTION, ENROLMENT, nextStep, type ReferralSummary } from '@/domain/referrals';

export const metadata: Metadata = { title: 'Referral reviews' };

export default async function ReferralReviews() {
  const { db, hasRole, stepUp } = await requireStaff('/admin/referral-reviews', 'referral_reviewer');
  if (!hasRole)
    return (
      <PermissionNeeded task="referral reviews" who="Referral reviews are for Scour referral reviewers." />
    );
  const heading = (
    <TaskHeading
      title="Referral reviews"
      description="Introductions waiting for an independent attribution or enrolment decision. Schools you belong to are excluded."
    />
  );
  if (stepUp)
    return (
      <>
        {heading}
        <StepUpNeeded returnTo="/admin/referral-reviews" />
      </>
    );
  const { data, error } = await db.rpc('referral_review_queue');
  const queue = (data as ReferralSummary[] | null) ?? [];
  return (
    <>
      {heading}
      <div className="mb-6">
        <SweepButton />
      </div>
      {error ? (
        <Notice tone="error" role="alert">
          The review queue could not be loaded. Reload the page to try again.
        </Notice>
      ) : queue.length === 0 ? (
        <EmptyState title="Nothing waiting for review">
          Introductions appear here when a school disputes one, misses its acknowledgment deadline, or reports
          an enrolment outcome.
        </EmptyState>
      ) : (
        <ScrollTable caption="Introductions waiting for review">
          <thead>
            <tr>
              <th>School and programme</th>
              <th>Status</th>
              <th>Next step</th>
              <th>Registered</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/admin/referral-reviews/${r.id}`}
                    className="font-bold text-teal-dark underline-offset-2 hover:underline"
                  >
                    {r.institution.name}
                  </Link>
                  <span className="block text-xs text-muted">
                    {r.offering.programme} · {r.intake.label}
                    {r.commissionable ? ' · partner terms' : ' · non-partner'}
                  </span>
                </td>
                <td>
                  <span className="flex flex-wrap gap-1">
                    <StatusPill map={ATTRIBUTION} value={r.attributionStatus} />
                    <StatusPill map={ENROLMENT} value={r.enrolmentStatus} />
                  </span>
                </td>
                <td className="text-sm">{nextStep(r, 'staff') ?? '—'}</td>
                <td className="text-xs whitespace-nowrap text-muted">{dateTime(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
      )}
    </>
  );
}
