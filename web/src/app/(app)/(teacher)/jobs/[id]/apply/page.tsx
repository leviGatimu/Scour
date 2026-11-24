import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { TaskHeading } from '@/components/layout/app-shell';
import { ApplyForm } from '@/components/recruitment/apply-form';
import type { TeacherApplicationSummary, TeacherWorkspace } from '@/components/recruitment/types';
import { ButtonLink } from '@/components/ui/button';
import { Facts } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { CONTRACT_LABEL, deadlineText, salaryText, type PublicVacancy } from '@/domain/recruitment';
import { LEVEL_LABEL } from '@/lib/format';
import { requireAccount } from '@/server/auth/account';
import { publicDb } from '@/server/db/public-client';

export const metadata: Metadata = { title: 'Apply', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ApplyPage({ params }: PageProps<'/jobs/[id]/apply'>) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const { db } = await requireAccount(`/jobs/${id.data}/apply`);
  const [vacancy, ws, apps] = await Promise.all([
    publicDb().rpc('public_vacancy', { p_id: id.data }),
    db.rpc('teacher_workspace'),
    db.rpc('teacher_applications_list'),
  ]);
  if (vacancy.error || ws.error || apps.error) throw new Error('apply_unavailable');
  const job = vacancy.data as PublicVacancy | null;
  if (!job) notFound();
  const workspace = ws.data as unknown as TeacherWorkspace;
  const existing = ((apps.data as unknown as TeacherApplicationSummary[]) ?? []).find((a) => a.id === job.id);

  let body;
  if (existing) {
    body = (
      <Notice title="You have already applied">
        Scour allows one application per vacancy.{' '}
        <Link href={`/teacher/applications/${existing.applicationId}`} className="font-bold underline">
          Follow your application
        </Link>
      </Notice>
    );
  } else if (!job.open) {
    body = (
      <Notice tone="warn" title="This vacancy is closed to new applications">
        The school is no longer accepting applications.{' '}
        <Link href="/jobs" className="font-bold underline">
          Explore open vacancies
        </Link>
      </Notice>
    );
  } else if (!workspace.profile) {
    body = (
      <div className="grid gap-5 rounded-[20px] border border-line bg-field p-6 md:p-8">
        <span className="grid size-12 place-items-center rounded-[14px] bg-soft text-teal-dark">
          <Icon name="user" className="size-6" />
        </span>
        <div>
          <h2 className="text-xl">First, a private teacher profile</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Add your name, subjects and levels once. You will come straight back here to choose a CV and
            review exactly what {job.institution.name} receives before anything is sent.
          </p>
        </div>
        <ButtonLink
          href={`/teacher/profile?next=${encodeURIComponent(`/jobs/${job.id}/apply`)}`}
          variant="primary"
          className="w-fit"
        >
          Create teacher profile <Icon name="arrow" />
        </ButtonLink>
      </div>
    );
  } else {
    body = (
      <ApplyForm
        vacancyId={job.id}
        schoolName={job.institution.name}
        questions={job.questions}
        workspace={workspace}
      />
    );
  }

  return (
    <>
      <TaskHeading
        crumbs={[
          { label: 'Explore jobs', href: '/jobs' },
          { label: job.title, href: `/jobs/${job.id}` },
        ]}
        title={`Apply: ${job.title}`}
        description={
          <>
            {job.institution.name}
            {job.synthetic && ' · fictional vacancy'}
          </>
        }
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">{body}</div>
        <aside className="grid content-start gap-4 lg:sticky lg:top-[84px] lg:self-start">
          <div className="grid gap-4 rounded-[20px] border border-line bg-field p-5">
            <div>
              <p className="text-xs text-muted">Apply by (Kigali time)</p>
              <p className="font-heading text-lg font-black">{deadlineText(job.deadline)}</p>
            </div>
            <Facts
              columns={2}
              items={[
                { label: 'Subject', value: job.subject },
                { label: 'Level', value: LEVEL_LABEL[job.level] ?? job.level },
                { label: 'Contract', value: CONTRACT_LABEL[job.contract] ?? job.contract },
                { label: 'Pay', value: salaryText(job.salary) },
              ]}
            />
            <Link
              href={`/jobs/${job.id}`}
              className="text-sm font-bold text-teal-dark underline-offset-4 hover:underline"
            >
              Read the full vacancy
            </Link>
          </div>
          <p className="px-1 text-xs leading-5 text-muted">
            Applying is free. The school decides who it hires, and sees only the copy you send.
          </p>
        </aside>
      </div>
    </>
  );
}
