import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { ReviewActions } from '@/components/staff-referrals/review-actions';
import { ReferralRecord } from '@/components/staff-referrals/referral-record';
import { requireStaff } from '@/server/auth/staff';
import { nextStep, type ReferralDetail } from '@/domain/referrals';

export const metadata: Metadata = { title: 'Referral review' };

export default async function ReferralReview({ params }: PageProps<'/admin/referral-reviews/[id]'>) {
  const raw = (await params).id;
  const id = z.uuid().safeParse(raw);
  if (!id.success) notFound();
  const returnTo = `/admin/referral-reviews/${id.data}`;
  const { db, hasRole, stepUp } = await requireStaff(returnTo, 'referral_reviewer');
  if (!hasRole)
    return (
      <PermissionNeeded task="referral reviews" who="Referral reviews are for Scour referral reviewers." />
    );
  if (stepUp)
    return (
      <>
        <TaskHeading
          title="Referral review"
          crumbs={[{ label: 'Referral reviews', href: '/admin/referral-reviews' }]}
        />
        <StepUpNeeded returnTo={returnTo} />
      </>
    );
  const { data, error } = await db.rpc('referral_detail', { p_referral: id.data });
  // Unauthorised and missing records look the same.
  if (error || !data) notFound();
  const r = data as unknown as ReferralDetail;
  if (r.viewer !== 'staff') notFound();
  const closed = r.attributionStatus === 'cancelled';
  return (
    <>
      <TaskHeading
        title={`${r.institution.name}: ${r.offering.programme}`}
        description={nextStep(r, 'staff') ?? 'No decision is waiting on this introduction.'}
        crumbs={[{ label: 'Referral reviews', href: '/admin/referral-reviews' }]}
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ReferralRecord r={r} />
        <aside className="xl:sticky xl:top-24 xl:self-start">
          <ReviewActions
            referralId={r.id}
            version={r.version}
            canReviewAttribution={['disputed_preexisting', 'acknowledgment_overdue'].includes(
              r.attributionStatus,
            )}
            canReviewEnrolment={[
              'school_reported_enrolled',
              'school_reported_not_enrolled',
              'awaiting_review',
              'disputed',
            ].includes(r.enrolmentStatus)}
            canAssist={
              !closed &&
              [
                'school_reported_enrolled',
                'school_reported_not_enrolled',
                'awaiting_review',
                'disputed',
              ].includes(r.enrolmentStatus)
            }
            erased={r.erased}
          />
        </aside>
      </div>
    </>
  );
}
