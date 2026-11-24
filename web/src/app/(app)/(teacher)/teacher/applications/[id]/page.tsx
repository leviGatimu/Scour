import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { TaskHeading } from '@/components/layout/app-shell';
import { ConfirmHire, WithdrawApplication } from '@/components/recruitment/teacher-actions';
import type { TeacherApplicationDetail } from '@/components/recruitment/types';
import { Facts, Panel, StatusPill, Timeline } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import {
  APPLICATION_STATUS,
  CONTRACT_LABEL,
  deadlineText,
  salaryText,
  VACANCY_STATUS,
} from '@/domain/recruitment';
import { LEVEL_LABEL } from '@/lib/format';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Your application', robots: { index: false } };
export const dynamic = 'force-dynamic';

const DONE = ['hired', 'rejected', 'withdrawn', 'vacancy_cancelled'];
const kigali = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Kigali' });

export default async function TeacherApplicationPage({
  params,
  searchParams,
}: PageProps<'/teacher/applications/[id]'>) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const submitted = (await searchParams).submitted === '1';
  const { db } = await requireAccount(`/teacher/applications/${id.data}`);
  const { data, error } = await db.rpc('teacher_application_detail', { p_app: id.data });
  if (error) {
    if (error.code === '42501') notFound();
    throw new Error('application_unavailable');
  }
  const a = data as unknown as TeacherApplicationDetail;
  const s = a.snapshot;
  return (
    <>
      <TaskHeading
        title={a.title}
        crumbs={[{ label: 'Applications', href: '/teacher/applications' }]}
        status={<StatusPill map={APPLICATION_STATUS} value={a.applicationStatus} />}
        description={
          <>
            <Link
              href={`/schools/${a.institution.slug}`}
              className="font-bold text-teal-dark underline-offset-4 hover:underline"
            >
              {a.institution.name}
            </Link>{' '}
            · sent {kigali(a.submittedAt)}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-6">
          {submitted && (
            <Notice role="status" title="Application sent">
              The school has your application. This page is your receipt; the school&apos;s updates appear
              below.
            </Notice>
          )}
          {a.applicationStatus === 'vacancy_cancelled' && (
            <Notice tone="warn" title="The school cancelled this vacancy">
              This is not a decision about you. The school&apos;s explanation is in the updates below.
            </Notice>
          )}
          {a.vacancyChangedSinceApplying && !DONE.includes(a.applicationStatus) && (
            <Notice title="The vacancy changed after you applied">
              You applied to version {a.appliedToVersion}. The school has since published changes; your
              submitted application is unchanged.{' '}
              <Link href={`/jobs/${a.id}`} className="font-bold underline">
                View the current vacancy
              </Link>
            </Notice>
          )}
          <Panel title="Updates from the school">
            <Timeline
              empty="No updates yet. The school has received your application."
              items={a.updates.map((u, i) => ({
                key: `${u.at}-${i}`,
                title: u.status ? (APPLICATION_STATUS[u.status]?.label ?? u.status) : 'Update',
                meta: kigali(u.at),
                body: u.message,
              }))}
            />
            <p className="text-xs text-muted">
              Emails, if any, are only reminders. This page is the record. Interview or offer details appear
              only when the school records them.
            </p>
          </Panel>
          <Panel
            title="What you sent"
            description="A saved copy. Editing your profile later does not change it."
          >
            <Facts
              items={[
                { label: 'Name', value: s.displayName },
                { label: 'Email', value: <span className="break-all">{s.contactEmail}</span> },
                { label: 'Phone', value: s.contactPhone ?? 'Not included' },
                { label: 'Subjects', value: s.subjects.join(', ') },
                { label: 'Levels', value: s.levels.map((l) => LEVEL_LABEL[l] ?? l).join(', ') },
                { label: 'CV', value: <span className="break-all">{s.cv.name}</span> },
              ]}
            />
            {s.qualifications.length > 0 && (
              <div>
                <p className="text-xs font-bold tracking-wide text-muted uppercase">
                  Qualifications (self-reported)
                </p>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {s.qualifications.map((q) => (
                    <li key={q.title + q.institution}>
                      {q.title}, {q.institution}
                      {q.year ? ` (${q.year})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {a.questions.map((q, i) => (
              <div key={q} className="border-t border-line pt-3">
                <p className="text-sm font-bold">{q}</p>
                <p className="mt-1 text-sm leading-6 whitespace-pre-line">{a.answers[i]}</p>
              </div>
            ))}
          </Panel>
        </div>
        <aside className="grid content-start gap-5">
          {a.applicationStatus === 'hired' && (
            <Panel title="Hiring outcome">
              <Facts
                columns={2}
                items={[
                  { label: 'School report', value: 'Hired' },
                  {
                    label: 'Your confirmation',
                    value:
                      a.hireConfirmation === 'confirmed_employment'
                        ? 'You confirmed employment'
                        : a.hireConfirmation === 'disputed'
                          ? 'You disagreed with the report'
                          : 'Not confirmed by you yet',
                  },
                ]}
              />
              {!a.hireConfirmation && <ConfirmHire id={a.applicationId} />}
            </Panel>
          )}
          <Panel title="Vacancy">
            <Facts
              columns={2}
              items={[
                { label: 'Subject', value: a.subject },
                { label: 'Level', value: LEVEL_LABEL[a.level] ?? a.level },
                { label: 'Contract', value: CONTRACT_LABEL[a.contract] ?? a.contract },
                { label: 'Pay', value: salaryText(a.salary) },
                { label: 'Deadline', value: deadlineText(a.deadline) },
                { label: 'Status', value: <StatusPill map={VACANCY_STATUS} value={a.status} /> },
              ]}
            />
          </Panel>
          {!DONE.includes(a.applicationStatus) && (
            <WithdrawApplication
              id={a.applicationId}
              version={a.applicationVersion}
              school={a.institution.name}
            />
          )}
        </aside>
      </div>
    </>
  );
}
