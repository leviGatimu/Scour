import type { Metadata } from 'next';
import Link from 'next/link';
import { z } from 'zod';
import { OfferingCard } from '@/components/offering-card';
import { ButtonLink } from '@/components/ui/button';
import { Pager } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';
import { EDUCATION_LEVELS, type EducationLevel } from '@/domain/catalogue';
import { cardFromRecord } from '@/lib/card-data';
import { LEVEL_LABEL } from '@/lib/format';
import { kigaliToday } from '@/server/api/http';
import { browsePage, fetchAreas } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Find a school' };
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 24;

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

  const filterQuery = (extra: Record<string, string> = {}) =>
    new URLSearchParams({
      ...(level ? { level } : {}),
      ...(loaded?.areaId ? { area: loaded.areaId } : {}),
      ...extra,
    }).toString();

  return (
    <>
      <PageHeading
        title="Find a school"
        description="Browse published public and private options by level and area, then open a school for its costs, periods, sources and what still needs confirming."
        actions={
          <ButtonLink href="/search" variant="primary">
            <Icon name="search" /> Describe what you need
          </ButtonLink>
        }
      >
        {loaded && (
          <form
            method="get"
            aria-label="Filter schools"
            className="grid gap-3 rounded-[18px] border border-line bg-field p-3 shadow-[0_10px_30px_-24px_rgba(16,46,67,0.5)] sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className="grid gap-1 px-1 text-xs font-bold text-muted">
              Education level
              <select
                name="level"
                defaultValue={level ?? ''}
                className="min-h-11 w-full px-3 text-sm font-bold text-ink"
              >
                <option value="">All levels</option>
                {EDUCATION_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABEL[l]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 px-1 text-xs font-bold text-muted">
              Area
              <select
                name="area"
                defaultValue={loaded.areaId ?? ''}
                className="min-h-11 w-full px-3 text-sm font-bold text-ink"
              >
                <option value="">Anywhere in Rwanda</option>
                {loaded.areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.kind === 'district'
                      ? `${a.name} (${loaded.areas.find((p) => p.id === a.parent_id)?.name ?? ''})`
                      : a.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-[12px] bg-teal px-6 text-[13px] font-extrabold text-white hover:bg-teal-dark"
            >
              Show schools
            </button>
          </form>
        )}
      </PageHeading>

      <div className="container-page py-10">
        {!loaded ? (
          <Notice tone="error" role="alert" title="The catalogue is temporarily unavailable">
            We won’t show a list we can’t verify. Please try again shortly.
          </Notice>
        ) : (
          (() => {
            const shown = loaded.records.slice(0, PAGE_SIZE);
            const more = loaded.records.length > PAGE_SIZE && shown.length > 0;
            return (
              <section aria-labelledby="list-heading" className="grid gap-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 id="list-heading" className="text-xl">
                      {shown.length === 0
                        ? 'No published schools match these filters'
                        : `${shown.length}${more ? '+' : ''} published options${after ? ', continued' : ''}`}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Listed alphabetically. This is a catalogue, not a ranking; your needs are checked on the
                      search page. Photos are illustrative.
                    </p>
                  </div>
                  {(level || loaded.areaId) && (
                    <Link
                      href="/schools"
                      className="text-sm font-bold text-teal-dark underline-offset-4 hover:underline"
                    >
                      Clear filters
                    </Link>
                  )}
                </div>
                {shown.length === 0 ? (
                  <Notice tone="info">
                    Scour has no published records for this level and area yet. That doesn’t mean there are no
                    schools there.{' '}
                    <Link href="/coverage" className="font-extrabold underline">
                      See current coverage
                    </Link>
                    .
                  </Notice>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {shown.map((r, i) => (
                      <OfferingCard key={r.offeringId} data={cardFromRecord(r, on)} priority={i < 3} />
                    ))}
                  </div>
                )}
                <Pager
                  label="Catalogue pages"
                  prev={after ? `/schools?${filterQuery()}` : undefined}
                  next={
                    more
                      ? `/schools?${filterQuery({
                          afterName: shown[shown.length - 1]!.institution.name,
                          afterId: shown[shown.length - 1]!.offeringId,
                        })}`
                      : undefined
                  }
                />
              </section>
            );
          })()
        )}
      </div>
    </>
  );
}
