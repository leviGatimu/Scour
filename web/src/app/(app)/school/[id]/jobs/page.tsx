import { TaskHeading } from '@/components/layout/app-shell';
import type { SchoolVacancyJson } from '@/components/recruitment/types';
import { PermissionNeeded } from '@/components/workspace/denied';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, RecordList, StatusPill } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { REVIEW_STATUS, VACANCY_STATUS, deadlineText } from '@/domain/recruitment';
import { requireSchool } from '@/server/auth/school';

export default async function SchoolJobs({ params }: PageProps<'/school/[id]/jobs'>) {
  const { db, institutionId, allowed } = await requireSchool((await params).id, 'hiring');
  if (!allowed)
    return (
      <PermissionNeeded
        task="teacher hiring"
        who="Hiring is a separate permission for your school membership."
      />
    );
  const { data, error } = await db.rpc('school_vacancies', { p_institution: institutionId });
  if (error) throw new Error('vacancies_unavailable');
  const vacancies = (data as unknown as SchoolVacancyJson[]) ?? [];
  const base = `/school/${institutionId}/jobs`;
  return (
    <>
      <TaskHeading
        title="Vacancies and applicants"
        description="Drafts and changes stay private until a Scour moderator approves them. Closing a vacancy never deletes applications."
        actions={
          <ButtonLink href={`${base}/new`} variant="primary">
            <Icon name="plus" /> New vacancy
          </ButtonLink>
        }
      />
      {vacancies.length === 0 ? (
        <EmptyState
          title="No vacancies yet"
          action={{ href: `${base}/new`, label: 'Create your first vacancy' }}
        >
          Published vacancies appear on Explore jobs and in the Careers section of your school profile.
        </EmptyState>
      ) : (
        <RecordList
          label="Your school's vacancies"
          items={vacancies.map((v) => {
            const deadline = v.published?.deadline ?? v.openVersion?.deadline;
            return {
              key: v.id,
              href: `${base}/${v.id}`,
              title: v.published?.title ?? v.openVersion?.title ?? 'Untitled vacancy',
              meta: `${deadline ? `Apply by ${deadlineText(deadline)}` : 'No deadline set'} · ${v.applicationCount} ${v.applicationCount === 1 ? 'application' : 'applications'}`,
              status: (
                <>
                  <StatusPill map={VACANCY_STATUS} value={v.status} />
                  {v.openVersion && <StatusPill map={REVIEW_STATUS} value={v.openVersion.reviewStatus} />}
                </>
              ),
            };
          })}
        />
      )}
    </>
  );
}
