import type { Metadata } from 'next';
import { TaskHeading } from '@/components/layout/app-shell';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, RecordList, StatusPill } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { ATTRIBUTION, ENROLMENT, nextStep, type ReferralSummary } from '@/domain/referrals';
import { LEVEL_LABEL, formatDate } from '@/lib/format';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Your school introductions', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ReferralsPage() {
  const { db } = await requireAccount('/referrals');
  const { data, error } = await db.rpc('family_referrals');
  const referrals = (data as ReferralSummary[] | null) ?? [];
  const waitingOnYou = referrals.filter((r) => nextStep(r, 'family')?.startsWith('The school reported'));
  return (
    <>
      <TaskHeading
        title="Your introductions"
        description="Schools you contacted through Scour, what each school has done, and what happens next. Only you and each school's admissions team can see them."
        actions={
          referrals.length > 0 && (
            <ButtonLink href="/schools">
              <Icon name="search" /> Find another school
            </ButtonLink>
          )
        }
      />
      {error ? (
        <Notice tone="error" role="alert" title="Your introductions could not be loaded">
          This is a temporary problem, not an empty list. Refresh the page to try again.
        </Notice>
      ) : referrals.length === 0 ? (
        <EmptyState title="No introductions yet" action={{ href: '/schools', label: 'Find a school' }} guide>
          Open a school&apos;s profile and choose Contact through Scour. You review exactly what the school
          receives before anything is sent, and you can follow its reply here.
        </EmptyState>
      ) : (
        <div className="grid gap-6">
          {waitingOnYou.length > 0 && (
            <Notice
              tone="warn"
              title={`${waitingOnYou.length === 1 ? 'A school is' : 'Schools are'} waiting for your answer`}
            >
              Open the introduction to confirm or correct the outcome the school reported.
            </Notice>
          )}
          <RecordList
            label="Your introductions"
            items={referrals.map((r) => {
              const step = nextStep(r, 'family');
              return {
                key: r.id,
                href: `/referrals/${r.id}`,
                title: r.institution.name,
                meta: (
                  <>
                    {r.learner.givenName ?? 'Learner (details removed)'} · {r.offering.programme} (
                    {LEVEL_LABEL[r.offering.level] ?? r.offering.level}) · {r.intake.label} · Sent{' '}
                    {formatDate(r.createdAt.slice(0, 10))}
                    {step && <span className="mt-1 block font-bold text-teal-dark">Next: {step}</span>}
                  </>
                ),
                status: (
                  <>
                    <StatusPill map={ATTRIBUTION} value={r.attributionStatus} />
                    {r.enrolmentStatus !== 'not_reported' && (
                      <StatusPill map={ENROLMENT} value={r.enrolmentStatus} />
                    )}
                  </>
                ),
              };
            })}
          />
        </div>
      )}
    </>
  );
}
