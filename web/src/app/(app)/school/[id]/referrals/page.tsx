import { TaskHeading } from '@/components/layout/app-shell';
import { SchoolQueue } from '@/components/referrals/school-queue';
import { PermissionNeeded } from '@/components/workspace/denied';
import { requireSchool } from '@/server/auth/school';
import type { ReferralSummary } from '@/domain/referrals';

export default async function SchoolReferrals({ params }: PageProps<'/school/[id]/referrals'>) {
  const { id } = await params;
  const { db, membership, allowed } = await requireSchool(id, 'admissions');
  if (!allowed)
    return (
      <PermissionNeeded
        task="introductions"
        who="Introductions are handled by staff with admissions permission."
      />
    );
  const { data, error } = await db.rpc('school_referral_queue', { p_institution: membership.institutionId });
  return (
    <>
      <TaskHeading
        title="Introductions"
        description="Families who chose Contact through Scour. Acknowledge each one, record progress, then report the outcome."
      />
      {error ? (
        <p role="alert" className="rounded-[12px] bg-stop-bg px-4 py-3 text-sm text-stop-ink">
          Introductions could not be loaded. Refresh to try again.
        </p>
      ) : (
        <SchoolQueue
          institutionId={membership.institutionId}
          referrals={(data as ReferralSummary[] | null) ?? []}
        />
      )}
    </>
  );
}
