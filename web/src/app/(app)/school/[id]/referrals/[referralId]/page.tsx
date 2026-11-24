import { notFound } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { loadReferral } from '@/components/referrals/load-referral';
import { ReferralProgress, ReferralRecord } from '@/components/referrals/referral-record';
import { SchoolActions } from '@/components/referrals/school-actions';
import { PermissionNeeded } from '@/components/workspace/denied';
import { Panel } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { requireSchool } from '@/server/auth/school';
import { nextStep } from '@/domain/referrals';

export default async function SchoolReferral({ params }: PageProps<'/school/[id]/referrals/[referralId]'>) {
  const { id, referralId } = await params;
  const { db, membership, allowed } = await requireSchool(id, 'admissions');
  if (!allowed)
    return (
      <PermissionNeeded
        task="introductions"
        who="Introductions are handled by staff with admissions permission."
      />
    );
  const r = await loadReferral(db, referralId);
  // The record must belong to this school and be seen through the admissions role, not as a family.
  if (r.viewer !== 'school' || r.institution.id !== membership.institutionId) notFound();
  const step = nextStep(r, 'school');
  return (
    <>
      <TaskHeading
        title={`${r.learner.givenName ?? 'Learner'} · ${r.offering.programme}`}
        description={r.intake.label}
        crumbs={[{ label: 'Introductions', href: `/school/${membership.institutionId}/referrals` }]}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 content-start gap-5">
          {step && <Notice title="Next step">{step}</Notice>}
          <Panel title="Progress">
            <ReferralProgress r={r} />
          </Panel>
          <ReferralRecord r={r} />
        </div>
        <div className="min-w-0">
          <div className="xl:sticky xl:top-[84px]">
            <SchoolActions r={r} />
          </div>
        </div>
      </div>
    </>
  );
}
