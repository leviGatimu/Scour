import Link from 'next/link';
import { TaskHeading } from '@/components/layout/app-shell';
import { EmptyState, RecordList, StatusPill, TaskCard } from '@/components/ui/data';
import { formatMinor, type InvoiceJson } from '@/domain/commission';
import { ATTRIBUTION, type ReferralSummary } from '@/domain/referrals';
import { requireSchool } from '@/server/auth/school';

/** School home: the real pending work for each permitted task. No invented metrics. */
export default async function SchoolOverview({ params }: PageProps<'/school/[id]'>) {
  const { id } = await params;
  const { db, membership } = await requireSchool(id);
  const base = `/school/${membership.institutionId}`;
  const can = (p: (typeof membership.permissions)[number]) => membership.permissions.includes(p);
  const [referrals, vacancies, billing] = await Promise.all([
    can('admissions') ? db.rpc('school_referral_queue', { p_institution: membership.institutionId }) : null,
    can('hiring') ? db.rpc('school_vacancies', { p_institution: membership.institutionId }) : null,
    can('billing') ? db.rpc('school_billing', { p_institution: membership.institutionId }) : null,
  ]);
  const queue = referrals && !referrals.error ? ((referrals.data as ReferralSummary[] | null) ?? []) : null;
  const needAck = (queue ?? []).filter((r) =>
    ['awaiting_acknowledgment', 'acknowledgment_overdue'].includes(r.attributionStatus),
  );
  const needReport = (queue ?? []).filter(
    (r) => r.attributionStatus === 'accepted' && r.enrolmentStatus === 'not_reported',
  );
  const jobs =
    vacancies && !vacancies.error
      ? ((vacancies.data as
          | { status: string; applicationCount: number; openVersion: { reviewStatus: string } | null }[]
          | null) ?? [])
      : null;
  const invoices = billing && !billing.error ? ((billing.data as InvoiceJson[] | null) ?? []) : null;
  const open = (invoices ?? []).filter((i) => !['paid', 'credited', 'void'].includes(i.status));

  return (
    <>
      <TaskHeading
        title={membership.institutionName}
        description="Your school's pending work in Scour. Only the tasks your membership allows are shown."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {can('admissions') && (
          <TaskCard
            href={`${base}/referrals`}
            icon="inbox"
            title="Admissions introductions"
            count={queue ? needAck.length : null}
            countLabel="to acknowledge"
          >
            {queue
              ? `${needReport.length} acknowledged with no outcome yet · ${queue.length} in total`
              : undefined}
          </TaskCard>
        )}
        {can('hiring') && (
          <TaskCard
            href={`${base}/jobs`}
            icon="briefcase"
            title="Vacancies and applicants"
            count={jobs ? jobs.reduce((n, j) => n + j.applicationCount, 0) : null}
            countLabel="applications"
          >
            {jobs
              ? `${jobs.filter((j) => j.status === 'published').length} published · ${jobs.filter((j) => j.openVersion?.reviewStatus === 'submitted').length} waiting for moderation`
              : undefined}
          </TaskCard>
        )}
        {can('billing') && (
          <TaskCard
            href={`${base}/billing`}
            icon="receipt"
            title="Billing"
            count={invoices ? open.length : null}
            countLabel={open.length === 1 ? 'open invoice' : 'open invoices'}
          >
            {invoices && open[0]
              ? `${open[0].number}: ${formatMinor(open[0].balanceMinor, open[0].currency)} outstanding`
              : invoices
                ? 'Nothing outstanding'
                : undefined}
          </TaskCard>
        )}
        {can('profile') && (
          <TaskCard href="/workspace" icon="edit" title="Profile facts">
            Propose fee, programme and language changes for review.
          </TaskCard>
        )}
      </div>

      {can('admissions') && (
        <section aria-labelledby="attention-h" className="mt-10 grid gap-3">
          <div className="flex items-end justify-between gap-3">
            <h2 id="attention-h" className="text-xl">
              Waiting for your acknowledgment
            </h2>
            {needAck.length > 5 && (
              <Link
                href={`${base}/referrals`}
                className="text-sm font-bold text-teal-dark underline-offset-4 hover:underline"
              >
                All {needAck.length}
              </Link>
            )}
          </div>
          {queue === null ? (
            <p role="alert" className="text-sm text-stop-ink">
              Introductions could not be loaded. Refresh to try again.
            </p>
          ) : needAck.length === 0 ? (
            <EmptyState title="You're up to date">
              No introduction is waiting for your acknowledgment.
            </EmptyState>
          ) : (
            <RecordList
              label="Introductions waiting for acknowledgment"
              items={needAck.slice(0, 5).map((r) => ({
                key: r.id,
                href: `${base}/referrals/${r.id}`,
                title: `${r.learner.givenName ?? 'Learner'} · ${r.offering.programme}`,
                meta: `${r.intake.label} · received ${r.createdAt.slice(0, 10)}`,
                status: <StatusPill map={ATTRIBUTION} value={r.attributionStatus} />,
              }))}
            />
          )}
        </section>
      )}
    </>
  );
}
