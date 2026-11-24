import { TaskHeading } from '@/components/layout/app-shell';
import { TaskCard } from '@/components/ui/data';
import type { IconName } from '@/components/ui/icon';
import { StepUpNeeded } from '@/components/workspace/denied';
import { requireStaff } from '@/server/auth/staff';

interface Card {
  title: string;
  href: string;
  icon: IconName;
  /** null when the queue could not be read, which is shown as such rather than as zero. */
  count: number | null;
  countLabel: string;
  detail?: string;
}

/** Real pending counts for the person's roles. Each queue is read under their own session. */
export default async function AdminOverview() {
  const { db, account, stepUp } = await requireStaff('/admin');
  if (stepUp)
    return (
      <>
        <TaskHeading title="Staff overview" description="Your queues appear once this session is verified." />
        <StepUpNeeded returnTo="/admin" />
      </>
    );
  const roles = account.staffRoles;
  const cards: Card[] = [];
  if (account.reviewerInstitutions.length > 0)
    cards.push({
      title: 'Claims and publication',
      href: '/review',
      icon: 'clipboard',
      count: account.reviewerInstitutions.length,
      countLabel: account.reviewerInstitutions.length === 1 ? 'assigned school' : 'assigned schools',
      detail: 'Authority claims and submitted fact changes for your assigned institutions.',
    });
  if (roles.includes('referral_reviewer')) {
    const { data, error } = await db.rpc('referral_review_queue');
    const q = error
      ? null
      : ((data as { attributionStatus: string; enrolmentStatus: string }[] | null) ?? []);
    const attribution = q?.filter((r) =>
      ['disputed_preexisting', 'acknowledgment_overdue'].includes(r.attributionStatus),
    ).length;
    const enrolment = q?.filter((r) => ['awaiting_review', 'disputed'].includes(r.enrolmentStatus)).length;
    cards.push({
      title: 'Referral reviews',
      href: '/admin/referral-reviews',
      icon: 'inbox',
      count: q ? q.length : null,
      countLabel: 'cases waiting',
      detail: q ? `${attribution} attribution and ${enrolment} enrolment decisions` : undefined,
    });
  }
  if (roles.includes('referral_reviewer') || roles.includes('finance')) {
    const { data, error } = await db.rpc('commission_ledger');
    const l = error
      ? null
      : (data as {
          awaitingApproval: unknown[];
          entitlements: { invoiced: boolean; status: string }[];
          invoices: { status: string }[];
          receipts: { status: string }[];
        } | null);
    cards.push({
      title: 'Commission and invoices',
      href: '/admin/commission',
      icon: 'money',
      count: l ? l.awaitingApproval.length : null,
      countLabel: 'awaiting a commission decision',
      detail: l
        ? `${l.entitlements.filter((e) => e.status === 'approved' && !e.invoiced).length} approved, not invoiced · ${l.invoices.filter((i) => ['disputed', 'overdue'].includes(i.status)).length} disputed or overdue · ${l.receipts.filter((r) => r.status === 'recorded').length} receipts to verify`
        : undefined,
    });
  }
  if (roles.includes('vacancy_moderator')) {
    const { data, error } = await db.rpc('vacancy_moderation_queue');
    cards.push({
      title: 'Vacancy moderation',
      href: '/admin/vacancy-reviews',
      icon: 'briefcase',
      count: error ? null : ((data as unknown[] | null)?.length ?? 0),
      countLabel: 'versions waiting',
      detail: 'Check legitimacy and requirements, then publish, return or reject.',
    });
  }
  return (
    <>
      <TaskHeading
        title="Staff overview"
        description="Pending work for your roles. Every decision records who made it, the reason and the time."
      />
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {cards.map((c) => (
          <TaskCard
            key={c.title}
            href={c.href}
            icon={c.icon}
            title={c.title}
            count={c.count}
            countLabel={c.countLabel}
          >
            {c.detail}
          </TaskCard>
        ))}
      </div>
    </>
  );
}
