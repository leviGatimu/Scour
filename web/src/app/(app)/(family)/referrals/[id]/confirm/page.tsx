import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { ConfirmEnrolment } from '@/components/referrals/family-actions';
import { loadReferral } from '@/components/referrals/load-referral';
import { Panel } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { ENROLMENT, STATEMENT_LABEL } from '@/domain/referrals';
import { formatDate } from '@/lib/format';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Confirm enrolment', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ConfirmPage({ params }: PageProps<'/referrals/[id]/confirm'>) {
  const { id } = await params;
  const { db } = await requireAccount(`/referrals/${id}/confirm`);
  const r = await loadReferral(db, id);
  if (r.viewer !== 'family') notFound();
  const report = r.enrolmentReports.at(-1);
  const awaiting = ['school_reported_enrolled', 'school_reported_not_enrolled'].includes(r.enrolmentStatus);
  const latest = r.familyStatements.at(-1);
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <TaskHeading
        crumbs={[
          { label: 'Your introductions', href: '/referrals' },
          { label: r.institution.name, href: `/referrals/${r.id}` },
        ]}
        title="Is the school's report right?"
        description="Your answer is recorded separately from the school's report. Scour reviews both; neither decides on its own."
      />
      {report && (
        <Notice title={`${r.institution.name} reported`}>
          {report.outcome === 'enrolled'
            ? `${r.learner.givenName ?? 'The learner'} enrolled on ${formatDate(report.enrolledOn)}.`
            : `${r.learner.givenName ?? 'The learner'} did not enrol.`}
        </Notice>
      )}
      <Panel>
        {awaiting ? (
          <ConfirmEnrolment r={r} />
        ) : (
          <div className="grid gap-2 text-sm leading-6">
            <p className="font-heading text-lg font-black">Nothing is needed from you right now</p>
            <p>
              Current status: <strong>{ENROLMENT[r.enrolmentStatus]?.label}</strong>.
            </p>
            {latest && <p>Your last answer: {STATEMENT_LABEL[latest.statement]}.</p>}
            <Link href={`/referrals/${r.id}`} className="font-bold text-teal-dark underline">
              Back to the introduction
            </Link>
          </div>
        )}
      </Panel>
      <p className="text-xs leading-5 text-muted">
        You are never asked to pay anything here. If you do not answer, the enrolment simply stays
        unconfirmed.
      </p>
    </div>
  );
}
