import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { FamilyActions } from '@/components/referrals/family-actions';
import { loadReferral } from '@/components/referrals/load-referral';
import { ReferralProgress, ReferralRecord } from '@/components/referrals/referral-record';
import { ButtonLink } from '@/components/ui/button';
import { Panel } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { nextStep } from '@/domain/referrals';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Your introduction', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ReferralPage({ params }: PageProps<'/referrals/[id]'>) {
  const { id } = await params;
  const { db } = await requireAccount(`/referrals/${id}`);
  const r = await loadReferral(db, id);
  // Schools and reviewers have their own workspace views of the same record.
  if (r.viewer !== 'family') notFound();
  const step = nextStep(r, 'family');
  const awaitingAnswer = ['school_reported_enrolled', 'school_reported_not_enrolled'].includes(
    r.enrolmentStatus,
  );
  return (
    <>
      <TaskHeading
        crumbs={[{ label: 'Your introductions', href: '/referrals' }]}
        title={`Introduction to ${r.institution.name}`}
        description={`${r.learner.givenName ?? 'Learner'} · ${r.offering.programme} · ${r.intake.label}`}
        actions={
          <ButtonLink href={`/schools/${r.institution.slug}`}>
            School profile <Icon name="external" />
          </ButtonLink>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 content-start gap-6">
          {(step || awaitingAnswer) && (
            <section
              aria-labelledby="next-h"
              className={`flex flex-col gap-4 rounded-[20px] p-5 md:flex-row md:items-center md:p-6 ${awaitingAnswer ? 'bg-teal-deep text-white' : 'border border-line bg-soft/60'}`}
            >
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[11px] font-extrabold tracking-wide uppercase ${awaitingAnswer ? 'text-[#9bcfc4]' : 'text-teal-dark'}`}
                >
                  {awaitingAnswer ? 'Your answer is needed' : 'What happens next'}
                </p>
                <h2 id="next-h" className={`mt-1 text-lg leading-snug ${awaitingAnswer ? 'text-white' : ''}`}>
                  {step}
                </h2>
              </div>
              {awaitingAnswer && (
                <ButtonLink href={`/referrals/${r.id}/confirm`} variant="primary" className="shrink-0">
                  Answer the school&apos;s report <Icon name="arrow" />
                </ButtonLink>
              )}
            </section>
          )}
          <Panel title="Progress">
            <ReferralProgress r={r} />
          </Panel>
          <ReferralRecord r={r} />
          <p className="text-xs leading-5 text-muted">
            {r.commissionable
              ? 'This school is a Scour partner for this intake: Scour may receive a fee from the school if your child enrols through this introduction. You never pay it, and it never changes search results.'
              : 'This school has no partner arrangement for this intake. Scour receives nothing either way.'}
          </p>
        </div>
        <aside className="min-w-0">
          <div className="lg:sticky lg:top-[84px]">
            <FamilyActions r={r} />
          </div>
        </aside>
      </div>
    </>
  );
}
