import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { CloseVacancy } from '@/components/recruitment/close-vacancy';
import type { SchoolVacancyJson, VacancyVersionJson } from '@/components/recruitment/types';
import { VacancyForm } from '@/components/recruitment/vacancy-form';
import { ButtonLink } from '@/components/ui/button';
import { Facts, Panel, StatusPill } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { PermissionNeeded } from '@/components/workspace/denied';
import {
  CONTRACT_LABEL,
  REVIEW_STATUS,
  VACANCY_STATUS,
  deadlineText,
  salaryText,
} from '@/domain/recruitment';
import { LEVEL_LABEL } from '@/lib/format';
import { requireSchool } from '@/server/auth/school';

export default async function SchoolVacancy({
  params,
  searchParams,
}: PageProps<'/school/[id]/jobs/[jobId]'>) {
  const { id, jobId } = await params;
  const saved = (await searchParams).saved;
  const { db, institutionId, allowed } = await requireSchool(id, 'hiring');
  if (!allowed)
    return (
      <PermissionNeeded
        task="teacher hiring"
        who="Hiring is a separate permission for your school membership."
      />
    );
  const { data, error } = await db.rpc('school_vacancies', { p_institution: institutionId });
  if (error) throw new Error('vacancies_unavailable');
  const v = ((data as unknown as SchoolVacancyJson[]) ?? []).find((x) => x.id === jobId);
  if (!v) notFound();
  const pub = v.published;
  const closed = ['closed', 'filled', 'cancelled'].includes(v.status);
  const editable: VacancyVersionJson | null =
    v.openVersion ??
    (pub
      ? {
          id: '',
          version: pub.version,
          reviewStatus: 'approved',
          moderationReason: null,
          title: pub.title,
          subject: pub.subject,
          level: pub.level,
          contract: pub.contract,
          requirements: pub.requirements,
          description: pub.description,
          questions: pub.questions,
          deadline: pub.deadline,
          salaryMinMinor: pub.salary?.minMinor ?? null,
          salaryMaxMinor: pub.salary?.maxMinor ?? null,
          salaryCurrency: pub.salary?.currency ?? null,
          salaryPeriod: pub.salary?.period ?? null,
        }
      : null);
  const base = `/school/${institutionId}/jobs`;
  return (
    <>
      <TaskHeading
        title={pub?.title ?? v.openVersion?.title ?? 'Vacancy'}
        crumbs={[{ label: 'Vacancies', href: base }]}
        description={v.statusReason ? `Recorded reason: ${v.statusReason}` : undefined}
        status={<StatusPill map={VACANCY_STATUS} value={v.status} />}
        actions={
          <ButtonLink href={`${base}/${v.id}/applications`} variant="teal">
            Applicants ({v.applicationCount})
          </ButtonLink>
        }
      />
      <div className="grid gap-6">
        {saved === 'submitted' && (
          <Notice role="status" title="Submitted for moderation">
            A Scour moderator will review it. Until then, nothing changes publicly.
          </Notice>
        )}
        {saved === 'draft' && <Notice role="status">Draft saved. Submit it when ready.</Notice>}
        {pub ? (
          <Panel
            title={`Published version ${pub.version}`}
            actions={
              v.status === 'published' ? (
                <Link href={`/jobs/${v.id}`} className="text-sm font-bold text-teal-dark underline">
                  View public page
                </Link>
              ) : undefined
            }
          >
            <Facts
              items={[
                {
                  label: 'Subject and level',
                  value: `${pub.subject} · ${LEVEL_LABEL[pub.level] ?? pub.level}`,
                },
                { label: 'Contract', value: CONTRACT_LABEL[pub.contract] ?? pub.contract },
                { label: 'Pay', value: salaryText(pub.salary) },
                { label: 'Deadline', value: deadlineText(pub.deadline) },
                { label: 'Open for applications', value: pub.open ? 'Yes' : 'No' },
              ]}
            />
          </Panel>
        ) : (
          <Notice>This vacancy has never been published.</Notice>
        )}
        {!closed && (
          <Panel
            title={
              v.openVersion ? `Change in progress (version ${v.openVersion.version})` : 'Propose a change'
            }
            actions={
              v.openVersion ? (
                <StatusPill map={REVIEW_STATUS} value={v.openVersion.reviewStatus} />
              ) : undefined
            }
          >
            <VacancyForm institutionId={institutionId} vacancyId={v.id} campuses={[]} initial={editable} />
          </Panel>
        )}
        {!closed && (pub || v.status !== 'draft') && (
          <Panel title="Close, fill or cancel">
            <CloseVacancy institutionId={institutionId} vacancyId={v.id} version={v.version} />
          </Panel>
        )}
      </div>
    </>
  );
}
