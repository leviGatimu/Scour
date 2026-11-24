import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ButtonLink } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Pill } from '@/components/ui/pill';
import { CONTRACT_LABEL, deadlineText, salaryText, type PublicVacancy } from '@/domain/recruitment';
import { LEVEL_LABEL } from '@/lib/format';
import { publicDb } from '@/server/db/public-client';

export const dynamic = 'force-dynamic';

async function load(raw: string): Promise<PublicVacancy | null> {
  const id = z.uuid().safeParse(raw);
  if (!id.success) return null;
  const { data, error } = await publicDb().rpc('public_vacancy', { p_id: id.data });
  if (error) throw new Error('vacancy_unavailable');
  return (data as PublicVacancy | null) ?? null;
}

export async function generateMetadata({ params }: PageProps<'/jobs/[id]'>): Promise<Metadata> {
  const job = await load((await params).id).catch(() => null);
  return job ? { title: `${job.title} · ${job.institution.name}` } : { title: 'Vacancy' };
}

export default async function JobPage({ params }: PageProps<'/jobs/[id]'>) {
  const job = await load((await params).id);
  if (!job) notFound();
  const closedReason =
    job.status === 'filled'
      ? 'The school has filled this position.'
      : job.status === 'closed'
        ? 'The school has closed this vacancy.'
        : job.status === 'cancelled'
          ? 'The school cancelled this vacancy.'
          : 'The application deadline has passed.';
  const facts = [
    ['Subject', job.subject],
    ['Level', LEVEL_LABEL[job.level] ?? job.level],
    ['Contract', CONTRACT_LABEL[job.contract] ?? job.contract],
    ['Pay', salaryText(job.salary)],
    ['Workplace', job.campus ? job.campus.name : 'Not specified by the school'],
  ];
  return (
    <div className="pb-24 lg:pb-16">
      <div className="bg-cream">
        <div className="container-page pt-6 pb-10">
          <nav aria-label="Breadcrumb" className="text-xs">
            <ol className="flex flex-wrap items-center gap-1.5 text-muted">
              <li className="flex items-center gap-1.5">
                <Link href="/jobs" className="font-bold text-teal-dark hover:underline">
                  Explore jobs
                </Link>
                <Icon name="next" className="size-3" />
              </li>
              <li aria-current="page" className="truncate">
                {job.title}
              </li>
            </ol>
          </nav>
          <div className="mt-4 flex flex-wrap gap-2">
            {job.open ? (
              <Pill tone="ok">Open for applications</Pill>
            ) : (
              <Pill tone="neutral">Closed to applications</Pill>
            )}
            {job.synthetic && <Pill tone="warn">Fictional vacancy</Pill>}
          </div>
          <h1 className="mt-3 max-w-4xl text-[clamp(30px,4vw,48px)] break-words">{job.title}</h1>
          <p className="mt-3 text-[15px] text-muted">
            <Link
              href={`/schools/${job.institution.slug}#careers`}
              className="font-bold text-teal-dark underline-offset-4 hover:underline"
            >
              {job.institution.name}
            </Link>
            {job.campus?.areaName && <> · {job.campus.areaName}</>}
          </p>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {facts.map(([k, v]) => (
              <div key={k} className="rounded-[14px] border border-line bg-field px-4 py-3">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="mt-0.5 text-sm font-bold break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="container-page mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-10">
          {job.synthetic && (
            <Notice tone="warn" title="Fictional vacancy">
              This school and vacancy are demonstration data. No real school will receive an application.
            </Notice>
          )}
          <section aria-labelledby="req-h">
            <h2 id="req-h" className="text-2xl">
              Requirements
            </h2>
            <p className="mt-4 max-w-3xl text-[15px] leading-8 whitespace-pre-line">{job.requirements}</p>
          </section>
          {job.description && (
            <section aria-labelledby="about-h">
              <h2 id="about-h" className="text-2xl">
                About the role
              </h2>
              <p className="mt-4 max-w-3xl text-[15px] leading-8 whitespace-pre-line">{job.description}</p>
            </section>
          )}
          {job.questions.length > 0 && (
            <section aria-labelledby="q-h" className="rounded-[20px] border border-line bg-field p-6">
              <h2 id="q-h" className="text-xl">
                Questions you will answer
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-6">
                {job.questions.map((q, i) => (
                  <li key={q} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-soft text-xs font-black text-teal-dark">
                      {i + 1}
                    </span>
                    {q}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 grid gap-4 rounded-[20px] border border-line bg-field p-6 shadow-[0_24px_50px_-40px_rgba(16,46,67,0.6)]">
            <div>
              <p className="text-xs text-muted">Apply by (Kigali time)</p>
              <p className="font-heading text-xl font-black">{deadlineText(job.deadline)}</p>
            </div>
            {job.open ? (
              <>
                <ButtonLink href={`/jobs/${job.id}/apply`} variant="primary">
                  Apply with your Scour profile <Icon name="arrow" />
                </ButtonLink>
                <p className="-mt-1 text-xs leading-5 text-muted">
                  You review exactly what the school receives before sending. Applying is free.
                </p>
              </>
            ) : (
              <Notice tone="info" title="Not accepting applications">
                {closedReason} If you already applied, you can still follow your application.
              </Notice>
            )}
            <p className="border-t border-line pt-4 text-xs leading-5 text-muted">
              The school decides who it hires. A listing does not verify credentials, guarantee hiring or
              describe school quality.
            </p>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-field/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <p className="min-w-0 text-xs text-muted">
            {job.open ? 'Apply by' : 'Closed'}
            <span className="block truncate text-sm font-bold text-ink">{deadlineText(job.deadline)}</span>
          </p>
          {job.open ? (
            <ButtonLink href={`/jobs/${job.id}/apply`} variant="primary" className="shrink-0">
              Apply
            </ButtonLink>
          ) : (
            <span className="text-xs font-bold text-muted">{closedReason}</span>
          )}
        </div>
      </div>
    </div>
  );
}
