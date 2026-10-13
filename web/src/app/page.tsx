import Link from 'next/link';
import { HomeEntry, type AreaOption } from '@/components/home/home-entry';
import { OfferingCard } from '@/components/offering-card';
import { ButtonLink } from '@/components/ui/button';
import { GuideMark } from '@/components/ui/guide';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { cardFromRecord } from '@/lib/card-data';
import { LEVELS, LEVEL_LABEL } from '@/lib/format';
import { kigaliToday } from '@/server/api/http';
import { browseCatalogue, fetchAreas, type AreaRow } from '@/server/catalogue/repository';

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

function Landscape() {
  return (
    <svg
      className="absolute inset-x-0 bottom-0 -z-10 h-[180px] w-full"
      viewBox="0 0 1440 230"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="#dceee7"
        d="M0 8C140 12 153 137 360 145C620 165 698 166 907 137C1201 105 1195 5 1440 44V230H0Z"
      />
      <path
        fill="#9bcfc4"
        d="M0 97C206 103 167 229 436 210C720 196 1005 225 1130 172C1290 105 1324 76 1440 77V230H0Z"
      />
      <path fill="#087f75" d="M0 141C160 111 175 249 480 228H1440V230H0Z" />
      <path fill="#075e59" d="M1440 133C1230 110 1286 223 1030 230H1440Z" />
    </svg>
  );
}

export default async function HomePage() {
  const on = kigaliToday();
  const [areas, featured] = await Promise.allSettled([
    fetchAreas(),
    browseCatalogue({ level: 'secondary', areaId: 'kigali' }, on, 3),
  ]);

  return (
    <main id="main">
      <section className="relative isolate overflow-hidden bg-cream pt-10 pb-28 text-center md:pb-36">
        <div className="container-page relative">
          <h1 className="text-[clamp(34px,4.5vw,56px)]">Find the right school for you.</h1>
          <p className="mt-3 text-[17px]">Your needs. Your school.</p>
          {areas.status === 'fulfilled' ? (
            <HomeEntry areas={areaOptions(areas.value)} />
          ) : (
            <div className="mx-auto mt-8 max-w-xl text-left">
              <Notice tone="warn" title="Search is temporarily unavailable" role="status">
                We couldn’t reach the school catalogue. Please try again in a moment.
              </Notice>
            </div>
          )}
          <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-muted">
            {['Free to explore', 'Public and private', 'No account needed'].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Icon name="check" className="size-3.5 text-teal" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <Landscape />
        <GuideMark
          size={130}
          className="absolute right-[max(16px,calc((100%-1210px)/2))] bottom-1 hidden md:block"
        />
      </section>

      <div className="container-page">
        {featured.status === 'fulfilled' && featured.value.length > 0 && (
          <section aria-labelledby="start-here" className="py-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="start-here" className="text-2xl">
                  A few places to start
                </h2>
                <p className="text-sm text-muted">Explore the possibilities. Keep what fits.</p>
              </div>
              <Link
                href="/schools"
                className="inline-flex items-center gap-1.5 text-sm font-extrabold text-teal-dark hover:underline"
              >
                View all schools <Icon name="arrow" />
              </Link>
            </div>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {featured.value.map((r) => (
                <OfferingCard key={r.offeringId} data={cardFromRecord(r, on)} />
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-muted">
              Alphabetical examples from Kigali secondary schools. Not a ranking or a recommendation.
            </p>
          </section>
        )}

        <section
          aria-labelledby="levels"
          className="grid gap-6 border-t border-line py-12 md:grid-cols-[1fr_1.3fr] md:items-center"
        >
          <div>
            <h2 id="levels" className="text-3xl">
              Every chapter has a starting point.
            </h2>
            <p className="mt-2 text-sm text-muted">Choose a level, then tell us what matters to you.</p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {LEVELS.map((l) => (
              <li key={l}>
                <Link
                  href={`/search?level=${l}`}
                  className="flex min-h-12 items-center justify-between gap-2 rounded-[12px] border border-line bg-soft/60 px-4 text-sm font-bold hover:bg-soft"
                >
                  <Icon name={l === 'university' ? 'book' : 'school'} className="text-teal" />
                  {LEVEL_LABEL[l]}
                  <Icon name="arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-start gap-5 rounded-[22px] bg-teal p-7 text-white md:flex-row md:items-center">
          <GuideMark size={84} />
          <div className="flex-1">
            <h2 className="text-2xl">Your needs don’t fit in a dropdown.</h2>
            <p className="mt-1 text-sm text-white">
              Describe them in your own words. We’ll show what we can check and what still needs a school’s
              confirmation.
            </p>
          </div>
          <ButtonLink href="/search" variant="primary">
            Try a search <Icon name="arrow" />
          </ButtonLink>
        </section>

        <section aria-label="How Scour helps" className="grid gap-8 py-14 md:grid-cols-3">
          {[
            ['search', 'Find your options', 'Start with your location, budget and learning needs.'],
            ['compare', 'See the differences', 'Compare costs and details, with missing facts kept visible.'],
            [
              'pin',
              'Prepare a confident visit',
              'Save your favourites and prepare the questions that matter.',
            ],
          ].map(([icon, title, text]) => (
            <article key={title}>
              <Icon name={icon as 'search'} className="size-6 text-teal" />
              <h3 className="mt-3 text-xl">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
