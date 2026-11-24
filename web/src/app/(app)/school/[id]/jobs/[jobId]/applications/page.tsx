import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { TaskHeading } from '@/components/layout/app-shell';
import type { SchoolApplicationRow, SchoolVacancyJson } from '@/components/recruitment/types';
import { EmptyState, ScrollTable, StatusPill } from '@/components/ui/data';
import { PermissionNeeded } from '@/components/workspace/denied';
import { SCHOOL_APPLICATION_STATUS } from '@/components/recruitment/types';
import { requireSchool } from '@/server/auth/school';

export default async function VacancyApplications({
  params,
}: PageProps<'/school/[id]/jobs/[jobId]/applications'>) {
  const { id, jobId } = await params;
  const { db, institutionId, allowed } = await requireSchool(id, 'hiring');
  if (!allowed)
    return (
      <PermissionNeeded
        task="teacher hiring"
        who="Hiring is a separate permission for your school membership."
      />
    );
  const vacancy = z.uuid().safeParse(jobId);
  if (!vacancy.success) notFound();
  const [apps, list] = await Promise.all([
    db.rpc('vacancy_applications', { p_vacancy: vacancy.data }),
    db.rpc('school_vacancies', { p_institution: institutionId }),
  ]);
  if (apps.error) {
    if (apps.error.code === '42501') notFound();
    throw new Error('applications_unavailable');
  }
  const v = ((list.data as unknown as SchoolVacancyJson[]) ?? []).find((x) => x.id === vacancy.data);
  if (!v) notFound();
  const rows = (apps.data as unknown as SchoolApplicationRow[]) ?? [];
  return (
    <>
      <TaskHeading
        title={`Applicants: ${v.published?.title ?? v.openVersion?.title ?? 'vacancy'}`}
        crumbs={[
          { label: 'Vacancies', href: `/school/${institutionId}/jobs` },
          { label: 'Vacancy', href: `/school/${institutionId}/jobs/${v.id}` },
        ]}
        description="Applicants' details are private to your school's hiring staff. Qualifications are self-reported."
      />
      {rows.length === 0 ? (
        <EmptyState title="No applications yet">
          Applications appear here as soon as teachers submit them.
        </EmptyState>
      ) : (
        <ScrollTable caption="Applications for this vacancy">
          <thead>
            <tr>
              <th scope="col">Applicant</th>
              <th scope="col">Subjects</th>
              <th scope="col">Experience</th>
              <th scope="col">Submitted</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/school/${institutionId}/applications/${r.id}`}
                    className="font-bold text-teal-dark underline-offset-2 hover:underline"
                  >
                    {r.displayName}
                  </Link>
                  {r.headline && <span className="block text-xs text-muted">{r.headline}</span>}
                </td>
                <td>{r.subjects.join(', ')}</td>
                <td>{r.experienceYears === null ? 'Not stated' : `${r.experienceYears} years`}</td>
                <td>{new Date(r.submittedAt).toLocaleDateString('en-GB')}</td>
                <td>
                  <StatusPill map={SCHOOL_APPLICATION_STATUS} value={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
      )}
    </>
  );
}
