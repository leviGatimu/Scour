import type { Metadata } from 'next';
import Link from 'next/link';
import { z } from 'zod';
import { OfferingCard } from '@/components/offering-card';
import { ButtonLink } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';
import { EDUCATION_LEVELS, type EducationLevel } from '@/domain/catalogue';
import { cardFromRecord } from '@/lib/card-data';
import { LEVEL_LABEL } from '@/lib/format';
import { kigaliToday } from '@/server/api/http';
import { browsePage, fetchAreas } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Explore schools' };
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 60;

export default async function SchoolsPage({ searchParams }: PageProps<'/schools'>) {
  const sp = await searchParams;
  const on = kigaliToday();
  // Level and area are safe public filters; they contain nothing personal.
  const level =
    typeof sp.level === 'string' && (EDUCATION_LEVELS as readonly string[]).includes(sp.level)
      ? (sp.level as EducationLevel)
      : null;
  const cursor = z
    .object({ name: z.string().max(300), id: z.uuid() })
    .safeParse({ name: sp.afterName, id: sp.afterId });
  const after = cursor.success ? cursor.data : null;
  const loaded = await (async () => {
    const areas = await fetchAreas();
    const areaId = typeof sp.area === 'string' && areas.some((a) => a.id === sp.area) ? sp.area : null;
    const records = await browsePage({ level, areaId }, on, after, PAGE_SIZE + 1);
    return { areas, areaId, records };
  })().catch(() => null);

  let content;
  if (loaded) {
    const { areas, areaId, records } = loaded;
    const shown = records.slice(0, PAGE_SIZE);
    const province = (id: string | null) => areas.find((a) => a.id === id)?.name ?? '';
    content = (
      <div className="grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <form
          method="get"
          className="h-fit rounded-[16px] border border-line bg-field p-5 lg:sticky lg:top-28"
          aria-label="Filter schools"
        >
          <h2 className="text-lg">Filter</h2>
          <label htmlFor="f-level" className="mt-4 block text-sm font-bold">
            Education level
          </label>
          <select id="f-level" name="level" defaultValue={level ?? ''} className="mt-1 min-h-11 w-full px-3">
            <option value="">All levels</option>
            {EDUCATION_LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABEL[l]}
              </option>
            ))}
          </select>
          <label htmlFor="f-area" className="mt-4 block text-sm font-bold">
            Area
          </label>
          <select id="f-area" name="area" defaultValue={areaId ?? ''} className="mt-1 min-h-11 w-full px-3">
            <option value="">Anywhere in Rwanda</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.kind === 'district' ? `${a.name} (${province(a.parent_id)})` : a.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="mt-4 min-h-11 w-full rounded-[12px] bg-teal font-extrabold text-white hover:bg-teal-dark"
          >
            Show schools
          </button>
          <div className="mt-6 border-t border-line pt-4 text-sm">
            <p className="font-bold">Have more to say?</p>
            <p className="text-muted">
              Budget, day or boarding and other needs are checked on the search page.
            </p>
            <Link href="/search" className="mt-1 inline-block font-extrabold text-teal-dark hover:underline">
              Describe your needs →
            </Link>
          </div>
        </form>
        <section aria-labelledby="list-heading">
          <h2 id="list-heading" className="text-xl">
            {shown.length === 0
              ? 'No published schools match these filters.'
              : `${shown.length}${records.length > PAGE_SIZE ? '+' : ''} published options`}
          </h2>
          <p className="mt-1 text-xs text-muted">
            Listed alphabetically. This is a catalogue, not a ranking; no needs are evaluated here.
            {after && ' You are viewing the next page of options.'}
          </p>
          {shown.length === 0 ? (
            <div className="mt-6">
              <Notice tone="info">
                Scour has no published records for this level and area yet. That doesn’t mean there are no
                schools there.{' '}
                <Link href="/coverage" className="font-extrabold underline">
                  See current coverage
                </Link>
                .
              </Notice>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((r) => (
                <OfferingCard key={r.offeringId} data={cardFromRecord(r, on)} />
              ))}
            </div>
          )}
          <nav aria-label="Catalogue pages" className="mt-6 flex flex-wrap gap-3">
            {after && (
              <ButtonLink
                href={
                  '/schools?' +
                  new URLSearchParams({
                    ...(level ? { level } : {}),
                    ...(areaId ? { area: areaId } : {}),
                  }).toString()
                }
              >
                First page
              </ButtonLink>
            )}
            {records.length > PAGE_SIZE && shown.length > 0 && (
              <ButtonLink
                href={
                  '/schools?' +
                  new URLSearchParams({
                    ...(level ? { level } : {}),
                    ...(areaId ? { area: areaId } : {}),
                    afterName: shown[shown.length - 1]!.institution.name,
                    afterId: shown[shown.length - 1]!.offeringId,
                  }).toString()
                }
              >
                Next options
              </ButtonLink>
            )}
          </nav>
        </section>
      </div>
    );
  } else {
    content = (
      <div className="py-8">
        <Notice tone="error" role="alert" title="The catalogue is temporarily unavailable">
          We won’t show a list we can’t verify. Please try again shortly.
        </Notice>
      </div>
    );
  }

  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Explore schools"
        description="Browse published options by level and area. Open a school to see its costs, periods, sources and what still needs confirming."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Explore schools' }]}
        actions={
          <ButtonLink href="/search" variant="primary">
            Search by your needs
          </ButtonLink>
        }
      />
      {content}
    </main>
  );
}
