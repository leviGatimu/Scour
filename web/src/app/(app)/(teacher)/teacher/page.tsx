import type { Metadata } from 'next';
import Link from 'next/link';
import { TaskHeading } from '@/components/layout/app-shell';
import type { TeacherApplicationSummary, TeacherWorkspace } from '@/components/recruitment/types';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, Panel, RecordList, StatusPill } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { APPLICATION_STATUS } from '@/domain/recruitment';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Teaching', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function TeacherOverview() {
  const { db } = await requireAccount('/teacher');
  const [ws, apps] = await Promise.all([db.rpc('teacher_workspace'), db.rpc('teacher_applications_list')]);
  if (ws.error || apps.error) throw new Error('teacher_workspace_unavailable');
  const workspace = ws.data as unknown as TeacherWorkspace;
  const applications = (apps.data as unknown as TeacherApplicationSummary[]) ?? [];
  const p = workspace.profile;
  const usableCvs = workspace.documents.filter((d) => d.scanStatus !== 'rejected');
  // Only the facts an application actually needs: a profile with subjects and levels, and a usable CV.
  const readiness = [
    { done: Boolean(p), text: 'Private teacher profile', href: '/teacher/profile' },
    {
      done: Boolean(p?.subjects.length && p.levels.length),
      text: 'Subjects and levels',
      href: '/teacher/profile',
    },
    { done: usableCvs.length > 0, text: 'A CV uploaded', href: '/teacher/profile#cvs' },
    {
      done: workspace.qualifications.length > 0,
      text: 'Qualifications listed (optional, self-reported)',
      href: '/teacher/profile#qualifications',
      optional: true,
    },
  ];
  const required = readiness.filter((r) => !r.optional);
  const ready = required.every((r) => r.done);
  const firstGap = required.find((r) => !r.done);
  return (
    <>
      <TaskHeading
        title={p ? `Hello, ${p.displayName}` : 'Your teaching space'}
        description="Your profile is private. A school sees your details only when you apply, and only what you reviewed before sending."
        actions={
          <ButtonLink href="/jobs" variant={ready ? 'primary' : 'secondary'}>
            <Icon name="search" /> Explore jobs
          </ButtonLink>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 content-start gap-6">
          {!ready && firstGap && (
            <section className="flex flex-col gap-4 rounded-[20px] bg-teal-deep p-6 text-white md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold tracking-wide text-[#9bcfc4] uppercase">
                  Your next step
                </p>
                <h2 className="mt-1 text-xl text-white">
                  {p ? `Add ${firstGap.text.toLowerCase()}` : 'Create your private teacher profile'}
                </h2>
                <p className="mt-1 text-sm text-[#cfe3dc]">
                  Then you can apply to any open vacancy in a few steps.
                </p>
              </div>
              <ButtonLink href={firstGap.href} variant="primary" className="shrink-0">
                {p ? 'Continue' : 'Create profile'} <Icon name="arrow" />
              </ButtonLink>
            </section>
          )}
          <section aria-labelledby="apps-h" className="grid gap-3">
            <div className="flex items-end justify-between gap-3">
              <h2 id="apps-h" className="text-xl">
                Recent applications
              </h2>
              {applications.length > 0 && (
                <Link
                  href="/teacher/applications"
                  className="text-sm font-bold text-teal-dark underline-offset-4 hover:underline"
                >
                  All {applications.length}
                </Link>
              )}
            </div>
            {applications.length === 0 ? (
              <EmptyState title="No applications yet" action={{ href: '/jobs', label: 'Explore jobs' }} guide>
                When you apply, each application and the school&apos;s updates appear here.
              </EmptyState>
            ) : (
              <RecordList
                label="Recent applications"
                items={applications.slice(0, 5).map((a) => ({
                  key: a.applicationId,
                  href: `/teacher/applications/${a.applicationId}`,
                  title: a.title,
                  meta: `${a.institution.name} · sent ${new Date(a.submittedAt).toLocaleDateString('en-GB', { timeZone: 'Africa/Kigali' })}`,
                  status: <StatusPill map={APPLICATION_STATUS} value={a.applicationStatus} />,
                }))}
              />
            )}
          </section>
        </div>
        <Panel
          title="Ready to apply?"
          description={ready ? 'You have everything an application needs.' : undefined}
        >
          <ul className="grid gap-1">
            {readiness.map((r) => (
              <li key={r.text}>
                <Link
                  href={r.href}
                  className="flex min-h-11 items-center gap-3 rounded-[12px] px-2 text-sm hover:bg-soft"
                >
                  <span
                    aria-hidden
                    className={`grid size-6 shrink-0 place-items-center rounded-full ${r.done ? 'bg-teal text-white' : 'border border-field-line'}`}
                  >
                    {r.done && <Icon name="check" className="size-3.5" />}
                  </span>
                  <span className={r.done ? '' : 'font-bold'}>
                    {r.text}
                    <span className="sr-only">{r.done ? ' (done)' : ' (not yet)'}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
