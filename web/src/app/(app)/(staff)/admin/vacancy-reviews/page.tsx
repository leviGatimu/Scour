import Link from 'next/link';
import { TaskHeading } from '@/components/layout/app-shell';
import { ModerationDecision } from '@/components/recruitment/moderation';
import type { ModerationItem } from '@/components/recruitment/types';
import { EmptyState, Facts, Panel } from '@/components/ui/data';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { CONTRACT_LABEL, deadlineText, salaryText } from '@/domain/recruitment';
import { LEVEL_LABEL } from '@/lib/format';
import { requireStaff } from '@/server/auth/staff';

export default async function VacancyReviews() {
  const { db, hasRole, stepUp } = await requireStaff('/admin/vacancy-reviews', 'vacancy_moderator');
  const heading = (
    <TaskHeading
      title="Vacancy moderation"
      description="Publish only legitimate vacancies from the named school. Reject any that charge applicants, misstate the school or claim credentials it cannot check."
    />
  );
  if (!hasRole)
    return <PermissionNeeded task="vacancy moderation" who="Vacancy moderation is a separate staff role." />;
  if (stepUp)
    return (
      <>
        {heading}
        <StepUpNeeded returnTo="/admin/vacancy-reviews" />
      </>
    );
  const { data, error } = await db.rpc('vacancy_moderation_queue');
  if (error) throw new Error('moderation_unavailable');
  const queue = (data as unknown as ModerationItem[]) ?? [];
  return (
    <>
      {heading}
      {queue.length === 0 ? (
        <EmptyState title="Nothing waiting">Submitted vacancy versions appear here.</EmptyState>
      ) : (
        <div className="grid gap-6">
          {queue.map((v) => (
            <Panel key={v.versionId} title={`${v.title} (version ${v.version})`}>
              <p className="text-sm">
                <Link href={`/schools/${v.institutionSlug}`} className="font-bold text-teal-dark underline">
                  {v.institutionName}
                </Link>{' '}
                · submitted {new Date(v.submittedAt).toLocaleString('en-GB', { timeZone: 'Africa/Kigali' })}
              </p>
              <Facts
                items={[
                  { label: 'Subject and level', value: `${v.subject} · ${LEVEL_LABEL[v.level] ?? v.level}` },
                  { label: 'Contract', value: CONTRACT_LABEL[v.contract] ?? v.contract },
                  {
                    label: 'Pay',
                    value: salaryText(
                      v.salaryMinMinor
                        ? {
                            minMinor: v.salaryMinMinor,
                            maxMinor: v.salaryMaxMinor,
                            currency: v.salaryCurrency ?? 'RWF',
                            period: v.salaryPeriod ?? 'month',
                          }
                        : null,
                    ),
                  },
                  { label: 'Deadline', value: deadlineText(v.deadline) },
                  { label: 'School confirms no applicant fee', value: v.noApplicantFee ? 'Yes' : 'No' },
                ]}
              />
              <div>
                <p className="text-xs font-bold tracking-wide text-muted uppercase">Requirements</p>
                <p className="mt-1 text-sm leading-6 whitespace-pre-line">{v.requirements}</p>
              </div>
              {v.description && (
                <div>
                  <p className="text-xs font-bold tracking-wide text-muted uppercase">About the role</p>
                  <p className="mt-1 text-sm leading-6 whitespace-pre-line">{v.description}</p>
                </div>
              )}
              {v.questions.length > 0 && (
                <div>
                  <p className="text-xs font-bold tracking-wide text-muted uppercase">Questions</p>
                  <ol className="mt-1 list-decimal pl-5 text-sm">
                    {v.questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ol>
                </div>
              )}
              <ModerationDecision versionId={v.versionId} authorIsYou={v.authorIsYou} />
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
