import { TaskHeading } from '@/components/layout/app-shell';
import { VacancyForm } from '@/components/recruitment/vacancy-form';
import { Panel } from '@/components/ui/data';
import { PermissionNeeded } from '@/components/workspace/denied';
import { kigaliToday } from '@/server/api/http';
import { requireSchool } from '@/server/auth/school';
import { fetchInstitutionOfferings } from '@/server/catalogue/repository';

export default async function NewVacancy({ params }: PageProps<'/school/[id]/jobs/new'>) {
  const { institutionId, membership, allowed } = await requireSchool((await params).id, 'hiring');
  if (!allowed)
    return (
      <PermissionNeeded
        task="teacher hiring"
        who="Hiring is a separate permission for your school membership."
      />
    );
  const offerings = await fetchInstitutionOfferings(membership.institutionSlug, kigaliToday()).catch(
    () => [],
  );
  const campuses = [
    ...new Map(offerings.map((o) => [o.campus.id, { id: o.campus.id, name: o.campus.name }])).values(),
  ].filter((c) => !membership.campusId || c.id === membership.campusId);
  return (
    <>
      <TaskHeading
        title="New vacancy"
        crumbs={[{ label: 'Vacancies', href: `/school/${institutionId}/jobs` }]}
        description="Describe the role clearly. Nothing is public until a Scour moderator approves it."
      />
      <Panel>
        <VacancyForm
          institutionId={institutionId}
          vacancyId={null}
          campuses={campuses}
          fixedCampusId={membership.campusId}
          initial={null}
        />
      </Panel>
    </>
  );
}
