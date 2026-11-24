import Link from 'next/link';
import { FeeSheet } from '@/components/home/fee-sheet';
import { HomeEntry, type AreaOption } from '@/components/home/home-entry';
import { OfferingCard } from '@/components/offering-card';
import { ButtonLink } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Photo } from '@/components/ui/photo';
import { deadlineText, type PublicVacancy } from '@/domain/recruitment';
import { cardFromRecord } from '@/lib/card-data';
import { LEVELS, LEVEL_LABEL } from '@/lib/format';
import { PHOTOS } from '@/lib/imagery';
import { kigaliToday } from '@/server/api/http';
import { browseCatalogue, fetchAreas, type AreaRow } from '@/server/catalogue/repository';
import { publicDb } from '@/server/db/public-client';

export const dynamic = 'force-dynamic';

function areaOptions(rows: AreaRow[]): AreaOption[] {
  const provinces = rows.filter((r) => r.kind === 'province');
  const name = (id: string | null) => provinces.find((p) => p.id === id)?.name ?? '';
  return [
    ...provinces.map((p) => ({ id: p.id, label: p.name })),
    ...rows
      .filter((r) => r.kind === 'district')
      .map((d) => ({ id: d.id, label: `${d.name} (${name(d.parent_id)})` })),
  ];
}

/** Contour lines for Rwanda's hills behind the hero. Decorative only. */
function Contours() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 -z-10 size-full text-white opacity-[0.07]"
      viewBox="0 0 1440 720"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {Array.from({ length: 11 }, (_, i) => {
        const y = 140 + i * 52;
        return (
          <path
            key={i}
            d={`M-20 ${y + 40}C180 ${y - 60} 330 ${y + 90} 560 ${y}S900 ${y - 120} 1110 ${y - 10}S1380 ${y + 60} 1460 ${y - 30}`}
          />
        );
      })}
    </svg>
  );
}

const LEVEL_TEXT: Record<string, string> = {
  nursery: 'Early years and pre-primary',
  primary: 'P1 to P6',
  secondary: 'S1 to S6, day and boarding',
  tvet: 'Technical and vocational',
  university: 'Degrees and diplomas',
};

const STEPS: { title: string; text: string }[] = [
  {
    title: 'Say what you need',
    text: 'Level, area, budget and what matters to your child. Write it in your own words, or pick a few choices.',
  },
  {
    title: 'See what fits, and what is unknown',
    text: 'Scour checks what each school publishes. A missing fee stays unknown, so you know exactly what to ask.',
  },
  {
    title: 'Contact the school your way',
    text: 'Send an introduction through Scour and follow the reply, or use the school’s own reviewed contacts.',
  },
];

const FAQ = [
  [
    'Is Scour free for families?',
    'Yes. Searching, comparing and contacting schools through Scour are free, and you never need an account to search.',
  ],
  [
    'Does Scour rank schools or decide admission?',
    'No. Results are ordered by known compulsory cost, then name. They are not a quality score, and each school decides its own admissions.',
  ],
  [
    'Why do some costs say “Not confirmed”?',
    'Because at least one required fee is unknown or out of date. Scour never treats a missing fee as zero, so you can ask the school about it.',
  ],
  [
    'How does Scour make money?',
    'A partner school may pay Scour a fee when a learner it introduced enrols. This is shown before you contact the school and never changes search results or what you pay.',
  ],
  [
    'What happens when I contact a school through Scour?',
    'You choose exactly what to share and review it before sending. The school’s admissions staff receive it, and you can follow their reply on your introductions page.',
  ],
];

export default async function HomePage() {
  const on = kigaliToday();
  const [areas, featured, jobs] = await Promise.allSettled([
    fetchAreas(),
    browseCatalogue({ level: 'secondary', areaId: 'kigali' }, on, 3),
    publicDb().rpc('public_vacancies', { p_limit: 3 }),
  ]);
  const vacancies =
    jobs.status === 'fulfilled' && !jobs.value.error
      ? ((jobs.value.data as PublicVacancy[] | null) ?? [])
      : [];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-teal-deep text-white">
        <Contours />
        <div className="container-page grid items-center gap-x-12 gap-y-20 pt-12 pb-16 md:pt-20 md:pb-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-bold text-[#9bcfc4]">
              <Icon name="check" className="size-4 shrink-0" /> Free for families. No account needed to
              search.
            </p>
            <h1 className="mt-4 max-w-[14ch] text-[clamp(40px,6vw,76px)] leading-[0.98] text-white">
              Find the right school for you.
            </h1>
            <p className="mt-5 max-w-[52ch] text-[17px] leading-8 text-[#d3e7e0]">
              Public and private schools across Rwanda, with the fees, requirements and contacts they publish,
              and a plain note wherever something still needs checking.
            </p>
            {areas.status === 'fulfilled' ? (
              <HomeEntry areas={areaOptions(areas.value)} dark />
            ) : (
              <div className="mt-8 max-w-xl text-ink">
                <Notice tone="warn" title="Search is temporarily unavailable" role="status">
                  We couldn’t reach the school catalogue. Try again in a moment, or{' '}
                  <Link href="/schools" className="font-bold underline">
                    browse schools
                  </Link>
                  .
                </Notice>
              </div>
            )}
          </div>
          <FeeSheet />
        </div>
      </section>

      <nav aria-labelledby="levels-h" className="border-b border-line bg-cream">
        <div className="container-page py-8 md:py-10">
          <h2 id="levels-h" className="text-lg">
            Browse by level
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-0">
            {LEVELS.map((l) => (
              <li key={l} className="lg:border-l lg:border-line lg:px-5 lg:first:border-l-0 lg:first:pl-0">
                <Link
                  href={`/schools?level=${l}`}
                  className="group flex h-full min-h-11 flex-col justify-center py-2"
                >
                  <span className="flex items-center gap-2 font-heading text-[22px] font-black group-hover:text-teal-dark">
                    {LEVEL_LABEL[l]}
                    <Icon
                      name="arrow"
                      className="size-4 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                  </span>
                  <span className="text-[13px] text-muted">{LEVEL_TEXT[l]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {featured.status === 'fulfilled' && featured.value.length > 0 && (
        <section aria-labelledby="explore-h" className="container-page py-16 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="explore-h" className="text-[clamp(28px,3.2vw,40px)]">
                A few places to start in Kigali
              </h2>
              <p className="mt-1 max-w-[60ch] text-sm text-muted">
                Published secondary schools in alphabetical order. Not a ranking or a recommendation.
              </p>
            </div>
            <ButtonLink href="/schools">See all schools</ButtonLink>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.value.map((r) => (
              <OfferingCard key={r.offeringId} data={cardFromRecord(r, on)} />
            ))}
          </div>
        </section>
      )}

      <section
        id="how-it-works"
        aria-labelledby="how-h"
        className="scroll-mt-24 border-y border-line bg-field"
      >
        <div className="container-page grid gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <Photo
            photo={PHOTOS.classroomTeacher}
            ratio="aspect-[4/3] lg:aspect-[4/5]"
            sizes="(min-width: 1024px) 480px, 100vw"
            className="rounded-[28px]"
          />
          <div>
            <h2 id="how-h" className="text-[clamp(28px,3.2vw,44px)]">
              Clear facts. Your decision.
            </h2>
            <ol className="mt-10 grid gap-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-4">
                  <span className="font-heading text-[44px] leading-none font-black text-teal" aria-hidden>
                    {i + 1}
                  </span>
                  <div className="border-t border-line pt-3">
                    <h3 className="text-xl">{s.title}</h3>
                    <p className="mt-1.5 max-w-[56ch] text-[15px] leading-7 text-muted">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap gap-3 sm:pl-16">
              <ButtonLink href="/search" variant="primary">
                Describe what you need
              </ButtonLink>
              <ButtonLink href="/guides" variant="quiet">
                How to read school costs
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="For teachers and schools" className="container-page py-16 md:py-24">
        <div className="grid gap-6 lg:grid-cols-2">
          <article aria-labelledby="jobs-h" className="flex flex-col rounded-[28px] bg-cream p-7 md:p-10">
            <Icon name="briefcase" className="size-7 text-teal-dark" />
            <h2 id="jobs-h" className="mt-4 text-[clamp(24px,2.6vw,32px)]">
              Teaching jobs from schools on Scour
            </h2>
            <p className="mt-2 max-w-[48ch] text-[15px] leading-7 text-muted">
              Every vacancy is checked before it is published. Browsing and applying are free.
            </p>
            {vacancies.length > 0 && (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {vacancies.map((j) => (
                  <li key={j.id}>
                    <Link href={`/jobs/${j.id}`} className="group block min-h-11 py-3.5">
                      <span className="block min-w-0">
                        <span className="block font-bold break-words group-hover:text-teal-dark">
                          {j.title}
                        </span>
                        <span className="block text-[13px] text-muted">{j.institution.name}</span>
                      </span>
                      <span className="mt-1 block text-[13px] text-teal-dark">
                        Apply by {deadlineText(j.deadline)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto pt-8">
              <ButtonLink href="/jobs" variant="teal">
                Explore teaching jobs
              </ButtonLink>
            </div>
          </article>

          <article
            aria-labelledby="schools-h"
            className="relative isolate flex flex-col overflow-hidden rounded-[28px] bg-teal-dark p-7 text-white md:p-10"
          >
            <Photo
              photo={PHOTOS.campusBuilding}
              fill
              label={false}
              decorative
              sizes="(min-width: 1024px) 600px, 100vw"
              className="-z-10 opacity-20"
            />
            <Icon name="school" className="size-7 text-[#9bcfc4]" />
            <h2 id="schools-h" className="mt-4 text-[clamp(24px,2.6vw,32px)] text-white">
              Run a school? Keep its facts right.
            </h2>
            <p className="mt-2 max-w-[48ch] text-[15px] leading-7 text-[#d3e7e0]">
              Claim your free profile, propose reviewed changes, receive family introductions and hire
              teachers, each with its own permission.
            </p>
            <div className="mt-auto flex flex-wrap gap-3 pt-8">
              <ButtonLink href="/workspace" variant="primary">
                Claim your school
              </ButtonLink>
              <ButtonLink
                href="/for-schools"
                className="border-white/30 bg-transparent text-white hover:border-white/60 hover:bg-white/10"
              >
                How it works for schools
              </ButtonLink>
            </div>
          </article>
        </div>
      </section>

      <section aria-labelledby="faq-h" className="container-page pb-20 md:pb-28">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div>
            <h2 id="faq-h" className="text-[clamp(28px,3.2vw,40px)]">
              Questions families ask
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              More in{' '}
              <Link href="/guides" className="font-bold text-teal-dark underline">
                Choosing a school
              </Link>
              ,{' '}
              <Link href="/visit" className="font-bold text-teal-dark underline">
                visit questions
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className="font-bold text-teal-dark underline">
                Privacy
              </Link>
              .
            </p>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-[18px] font-black [&::-webkit-details-marker]:hidden">
                  {q}
                  <Icon
                    name="plus"
                    className="size-5 shrink-0 text-teal-dark transition-transform group-open:rotate-45"
                  />
                </summary>
                <p className="max-w-[65ch] pb-5 text-[15px] leading-7 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
