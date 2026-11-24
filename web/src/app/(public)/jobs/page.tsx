import type { Metadata } from 'next';
import Link from 'next/link';
import { z } from 'zod';
import { JobCard } from '@/components/recruitment/job-card';
import { EmptyState } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';
import { CONTRACT_LABEL, type PublicVacancy } from '@/domain/recruitment';
import { LEVEL_LABEL, LEVELS } from '@/lib/format';
import { fetchAreas } from '@/server/catalogue/repository';
import { publicDb } from '@/server/db/public-client';

export const metadata: Metadata = {
  title: 'Explore jobs',
  description: 'Browse teaching vacancies published by schools on Scour. Browsing and applying are free.',
};
export const dynamic = 'force-dynamic';

const filterSchema = z.object({
  subject: z.string().trim().max(60).optional().catch(undefined),
  level: z.enum(LEVELS).optional().catch(undefined),
  area: z
    .string()
    .regex(/^[a-z0-9-]+(\/[a-z0-9-]+)?$/)
    .optional()
    .catch(undefined),
  contract: z.enum(['permanent', 'fixed_term', 'part_time', 'temporary']).optional().catch(undefined),
  closed: z.literal('1').optional().catch(undefined),
});

const field = 'min-h-11 w-full px-3 text-sm font-bold text-ink';

export default async function JobsPage({ searchParams }: PageProps<'/jobs'>) {
  const raw = await searchParams;
  const f = filterSchema.parse({
    subject: typeof raw.subject === 'string' ? raw.subject : undefined,
    level: raw.level,
    area: raw.area,
    contract: raw.contract,
    closed: raw.closed,
  });
  const [areas, result] = await Promise.all([
    fetchAreas().catch(() => []),
    publicDb().rpc('public_vacancies', {
      p_subject: f.subject || null,
      p_level: f.level ?? null,
      p_area: f.area ?? null,
      p_contract: f.contract ?? null,
      p_include_closed: f.closed === '1',
      p_limit: 100,
    }),
  ]);
  const jobs = (result.data as PublicVacancy[] | null) ?? [];
  const areaName = (id: string) => areas.find((a) => a.id === id)?.name ?? id;

  const params = { subject: f.subject, level: f.level, area: f.area, contract: f.contract, closed: f.closed };
  const without = (key: keyof typeof params) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== key) q.set(k, v);
    const s = q.toString();
    return s ? `/jobs?${s}` : '/jobs';
  };
  const chips: { key: keyof typeof params; label: string }[] = [];
  if (f.subject) chips.push({ key: 'subject', label: `Subject: ${f.subject}` });
  if (f.level) chips.push({ key: 'level', label: LEVEL_LABEL[f.level] ?? f.level });
  if (f.area) chips.push({ key: 'area', label: areaName(f.area) });
  if (f.contract) chips.push({ key: 'contract', label: CONTRACT_LABEL[f.contract] ?? f.contract });
  if (f.closed) chips.push({ key: 'closed', label: 'Including closed' });

  return (
    <>
      <PageHeading
        eyebrow="For teachers"
        title="Explore teaching jobs"
        description="Vacancies published by schools after Scour checks they are legitimate. Browsing and applying are free; schools make every hiring decision."
      >
        <form
          method="get"
          aria-label="Filter jobs"
          className="grid gap-3 rounded-[18px] border border-line bg-field p-3 shadow-[0_10px_30px_-24px_rgba(16,46,67,0.5)] md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto] xl:items-end"
        >
          <label className="grid gap-1 px-1 text-xs font-bold text-muted">
            Subject or title
            <span className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
              />
              <input
                name="subject"
                defaultValue={f.subject ?? ''}
                maxLength={60}
                className={`${field} pl-9`}
              />
            </span>
          </label>
          <label className="grid gap-1 px-1 text-xs font-bold text-muted">
            Education level
            <select name="level" defaultValue={f.level ?? ''} className={field}>
              <option value="">All levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABEL[l]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 px-1 text-xs font-bold text-muted">
            Area
            <select name="area" defaultValue={f.area ?? ''} className={field}>
              <option value="">Anywhere</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.kind === 'district' ? `— ${a.name}` : a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 px-1 text-xs font-bold text-muted">
            Contract
            <select name="contract" defaultValue={f.contract ?? ''} className={field}>
              <option value="">Any contract</option>
              {Object.entries(CONTRACT_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-1">
            <button
              type="submit"
              className="min-h-11 flex-1 rounded-[12px] bg-teal px-6 text-[13px] font-extrabold text-white hover:bg-teal-dark"
            >
              Show jobs
            </button>
          </div>
          <label className="flex min-h-11 items-center gap-2 px-1 text-sm md:col-span-2 xl:col-span-5">
            <input
              type="checkbox"
              name="closed"
              value="1"
              defaultChecked={f.closed === '1'}
              className="size-5 accent-[var(--color-teal)]"
            />
            Include closed vacancies
          </label>
        </form>
      </PageHeading>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="results" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="results" className="text-xl" aria-live="polite">
              {result.error
                ? 'Jobs unavailable'
                : `${jobs.length} ${jobs.length === 1 ? 'vacancy' : 'vacancies'}${f.closed ? '' : ' open now'}`}
            </h2>
            {chips.length > 0 && (
              <Link href="/jobs" className="text-sm font-bold text-teal-dark underline">
                Clear all filters
              </Link>
            )}
          </div>
          {chips.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Applied filters">
              {chips.map((c) => (
                <li key={c.key}>
                  <Link
                    href={without(c.key)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-soft px-3 text-xs font-bold text-teal-dark hover:bg-surface"
                  >
                    {c.label} <Icon name="close" className="size-3" />
                    <span className="sr-only">(remove filter)</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 grid gap-4">
            {result.error ? (
              <Notice tone="error" role="alert" title="Job listings could not be loaded">
                This is a temporary problem on our side, not an empty result. Please try again in a moment.
              </Notice>
            ) : jobs.length === 0 ? (
              <EmptyState
                title="No vacancies match these filters"
                action={chips.length ? { href: '/jobs', label: 'Clear all filters' } : undefined}
              >
                {chips.length
                  ? 'Try a broader subject, another area or include closed vacancies.'
                  : 'No school has a published vacancy right now. Check back later.'}
              </EmptyState>
            ) : (
              jobs.map((j) => <JobCard key={j.id} job={j} />)
            )}
          </div>
        </section>
        <aside className="grid h-fit gap-4 lg:sticky lg:top-24">
          <div className="rounded-[20px] bg-teal-deep p-6 text-white">
            <p className="font-heading text-lg font-black">Apply in a few steps</p>
            <p className="mt-2 text-sm leading-6 text-[#cfe3dc]">
              Prepare a private profile and CV once. Each application sends the school a snapshot you review
              first.
            </p>
            <Link
              href="/teacher/profile"
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-[12px] bg-coral px-4 text-[13px] font-extrabold text-on-coral hover:bg-coral-hover"
            >
              Prepare your profile <Icon name="arrow" />
            </Link>
          </div>
          <p className="text-xs leading-5 text-muted">
            A listing does not guarantee hiring, verify any credential or describe school quality. Never pay a
            fee to apply: Scour rejects vacancies that charge applicants.
          </p>
        </aside>
      </div>
    </>
  );
}
