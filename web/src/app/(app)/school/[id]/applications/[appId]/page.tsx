import { notFound } from 'next/navigation';
import { z } from 'zod';
import { TaskHeading } from '@/components/layout/app-shell';
import { OpenCv, PrivateNote, StatusActions } from '@/components/recruitment/application-review';
import { SCHOOL_APPLICATION_STATUS, type SchoolApplicationDetail } from '@/components/recruitment/types';
import { Facts, Panel, StatusPill, Timeline } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { PermissionNeeded } from '@/components/workspace/denied';
import { LEVEL_LABEL } from '@/lib/format';
import { requireSchool } from '@/server/auth/school';

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Kigali' });

export default async function SchoolApplication({ params }: PageProps<'/school/[id]/applications/[appId]'>) {
  const { id, appId } = await params;
  const { db, institutionId, allowed } = await requireSchool(id, 'hiring');
  if (!allowed)
    return (
      <PermissionNeeded
        task="teacher hiring"
        who="Hiring is a separate permission for your school membership."
      />
    );
  const app = z.uuid().safeParse(appId);
  if (!app.success) notFound();
  const { data, error } = await db.rpc('school_application_detail', { p_app: app.data });
  if (error) {
    if (error.code === '42501') notFound();
    throw new Error('application_unavailable');
  }
  const a = data as unknown as SchoolApplicationDetail;
  // The route's school must own this application's vacancy, so one school's record never shows under another.
  const owned = await db.rpc('school_vacancies', { p_institution: institutionId });
  if (!((owned.data as unknown as { id: string }[] | null) ?? []).some((v) => v.id === a.vacancyId))
    notFound();
  const s = a.snapshot;
  return (
    <>
      <TaskHeading
        title={s.displayName}
        crumbs={[
          { label: 'Vacancies', href: `/school/${institutionId}/jobs` },
          { label: 'Applicants', href: `/school/${institutionId}/jobs/${a.vacancyId}/applications` },
        ]}
        description={`Applied ${when(a.submittedAt)} to vacancy version ${a.appliedToVersion}.`}
        status={<StatusPill map={SCHOOL_APPLICATION_STATUS} value={a.status} />}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid h-fit gap-6">
          {a.status === 'hired' && (
            <Notice title="Hiring outcome">
              Your school reported this hire.{' '}
              {a.hireConfirmation === 'confirmed_employment'
                ? 'The teacher confirmed their employment.'
                : a.hireConfirmation === 'disputed'
                  ? 'The teacher disagrees with this report.'
                  : 'The teacher has not confirmed it yet.'}
            </Notice>
          )}
          <Panel title="Submitted profile">
            <Facts
              items={[
                { label: 'Email', value: <span className="break-all">{s.contactEmail}</span> },
                { label: 'Phone', value: s.contactPhone ?? 'Not shared' },
                { label: 'Headline', value: s.headline ?? 'Not given' },
                { label: 'Subjects', value: s.subjects.join(', ') },
                { label: 'Levels', value: s.levels.map((l) => LEVEL_LABEL[l] ?? l).join(', ') },
                {
                  label: 'Experience',
                  value: s.experienceYears === null ? 'Not stated' : `${s.experienceYears} years`,
                },
              ]}
            />
            {s.about && <p className="text-sm leading-6 whitespace-pre-line">{s.about}</p>}
            <div>
              <p className="text-xs font-bold tracking-wide text-muted uppercase">
                Qualifications (self-reported, not verified)
              </p>
              {s.qualifications.length ? (
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {s.qualifications.map((q) => (
                    <li key={q.title + q.institution}>
                      {q.title}, {q.institution}
                      {q.year ? ` (${q.year})` : ''}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm">None listed</p>
              )}
            </div>
          </Panel>
          {a.questions.length > 0 && (
            <Panel title="Answers">
              {a.questions.map((q, i) => (
                <div key={q}>
                  <p className="text-sm font-bold">{q}</p>
                  <p className="mt-1 text-sm whitespace-pre-line">{a.answers[i]}</p>
                </div>
              ))}
            </Panel>
          )}
          <Panel title="History">
            <Timeline
              items={a.events.map((e, i) => ({
                key: `${e.at}-${i}`,
                title: `${e.to ? (SCHOOL_APPLICATION_STATUS[e.to as keyof typeof SCHOOL_APPLICATION_STATUS]?.label ?? e.to) : 'Update'} · ${e.actorKind}`,
                meta: `${when(e.at)}${e.visible ? ' · shown to the applicant' : ''}`,
                body: e.message,
              }))}
            />
          </Panel>
        </div>
        <aside className="grid h-fit gap-6">
          <Panel title="CV">
            <p className="text-sm break-all">{a.cv.name}</p>
            <OpenCv documentId={a.cv.id} applicationId={a.id} scanStatus={a.cv.scanStatus} />
          </Panel>
          <Panel title="Decision">
            <p className="text-xs leading-5 text-muted">
              Your school decides. Each change records who made it and when.
            </p>
            <StatusActions applicationId={a.id} status={a.status} version={a.version} />
          </Panel>
          <Panel title="Private notes">
            {a.notes.length > 0 ? (
              <ul className="grid gap-2">
                {a.notes.map((n, i) => (
                  <li key={i} className="rounded-[10px] bg-surface p-3 text-sm">
                    <p className="whitespace-pre-line">{n.note}</p>
                    <p className="mt-1 text-xs text-muted">{when(n.at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No notes yet.</p>
            )}
            <PrivateNote applicationId={a.id} />
          </Panel>
        </aside>
      </div>
    </>
  );
}
