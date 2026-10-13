import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContactAction } from '@/components/contact-action';
import { SelectionControls } from '@/components/selection-controls';
import { GuideMark } from '@/components/ui/guide';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Pill } from '@/components/ui/pill';
import { isEvidenceCurrent, type Evidence, type OfferingRecord } from '@/domain/catalogue';
import { costSummaryToJson, defaultCurrency, defaultRecurrence, summariseCost } from '@/domain/matching/cost';
import { costGapMessage } from '@/domain/matching/evaluate';
import { areaLabel } from '@/lib/card-data';
import {
  LEVEL_LABEL,
  MODE_LABEL,
  RECURRENCE_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
  costHeadline,
  formatDate,
  languagesLabel,
} from '@/lib/format';
import { kigaliToday } from '@/server/api/http';
import { fetchInstitutionOfferings } from '@/server/catalogue/repository';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const on = kigaliToday();
  const records = await fetchInstitutionOfferings(slug, on);
  return records.length ? { records, on } : null;
}

export async function generateMetadata({ params }: PageProps<'/schools/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug).catch(() => null);
  return { title: data ? data.records[0]!.institution.name : 'School not found' };
}

function statusTone(status: string): 'ok' | 'warn' | 'stop' | 'neutral' {
  return status === 'supported'
    ? 'ok'
    : status === 'not_applicable'
      ? 'neutral'
      : status === 'unknown'
        ? 'warn'
        : 'stop';
}

function EvidenceNote({ evidence, on }: { evidence: Evidence | null; on: string }) {
  if (!evidence) return <span className="text-warn-ink">No evidence recorded</span>;
  const current = isEvidenceCurrent(evidence, on);
  return (
    <span className={current ? 'text-muted' : 'font-bold text-warn-ink'}>
      {current ? 'Reviewed' : 'Out of date — reviewed'}{' '}
      {formatDate(evidence.reviewedOn ?? evidence.observedOn)}
    </span>
  );
}

export default async function SchoolPage({ params, searchParams }: PageProps<'/schools/[slug]'>) {
  const { slug } = await params;
  const { offering: offeringParam } = await searchParams;
  const data = await load(slug);
  if (!data) notFound();
  const { records, on } = data;
  const selected: OfferingRecord = records.find((r) => r.offeringId === offeringParam) ?? records[0]!;
  const inst = selected.institution;
  const synthetic = selected.environment === 'synthetic';
  const { currency, exponent } = defaultCurrency(selected);
  const cost = costSummaryToJson(
    summariseCost(selected, on, defaultRecurrence(selected), currency, exponent),
  );
  const headline = costHeadline(cost);

  const evidence = new Map<string, Evidence>();
  for (const e of [
    inst.identityEvidence,
    selected.campus.locationEvidence,
    selected.period?.feeScheduleEvidence,
    ...(selected.period?.feeItems.map((f) => f.evidence) ?? []),
    ...selected.entryRequirements.map((x) => x.evidence),
    ...selected.supportFacts.map((x) => x.evidence),
  ]) {
    if (e) evidence.set(e.id, e);
  }

  const sections = [
    ['overview', 'Overview'],
    ['fees', 'Fees & costs'],
    ['academics', 'Academics'],
    ['life', 'School life'],
    ['location', 'Location'],
    ['sources', 'Sources & updates'],
  ] as const;

  return (
    <main id="main" className="container-page pb-8">
      <nav aria-label="Breadcrumb" className="pt-6 text-xs">
        <ol className="flex flex-wrap gap-1.5 text-muted">
          <li>
            <Link href="/" className="text-teal-dark hover:underline">
              Home
            </Link>{' '}
            /
          </li>
          <li>
            <Link href="/schools" className="text-teal-dark hover:underline">
              Explore schools
            </Link>{' '}
            /
          </li>
          <li aria-current="page">{inst.name}</li>
        </ol>
      </nav>

      <header className="flex flex-col gap-5 py-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap gap-2">
            <Pill tone="teal">{TYPE_LABEL[inst.type]}</Pill>
            {synthetic && <Pill tone="warn">Fictional demo profile</Pill>}
          </div>
          <h1 className="mt-3 text-[clamp(30px,4vw,46px)]">{inst.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-muted">
            <Icon name="pin" /> {areaLabel(selected)} · {LEVEL_LABEL[selected.level]} ·{' '}
            {MODE_LABEL[selected.mode]}
          </p>
        </div>
        <SelectionControls option={{ offeringId: selected.offeringId, slug: inst.slug, name: inst.name }} />
      </header>

      {records.length > 1 && (
        <nav
          aria-label="Campuses and programmes"
          className="mb-6 rounded-[16px] border border-line bg-field p-4"
        >
          <p className="text-sm font-bold">
            This institution has {records.length} published options. Facts below belong to the selected one
            only.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {records.map((r) => {
              const current = r.offeringId === selected.offeringId;
              return (
                <li key={r.offeringId}>
                  <Link
                    href={`/schools/${inst.slug}?offering=${r.offeringId}`}
                    aria-current={current ? 'true' : undefined}
                    className={`inline-flex min-h-11 flex-col justify-center rounded-[12px] border px-3 py-1.5 text-xs ${current ? 'border-teal bg-soft font-extrabold text-teal-dark' : 'border-line hover:bg-soft'}`}
                  >
                    <span>{r.campus.name}</span>
                    <span>
                      {LEVEL_LABEL[r.level]} · {MODE_LABEL[r.mode]} · {r.programmeName}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <nav
        aria-label="Sections"
        className="sticky top-[72px] z-10 -mx-4 overflow-x-auto border-b border-line bg-surface/95 px-4 backdrop-blur md:top-[73px]"
      >
        <ul className="flex gap-1 text-[13px] font-bold">
          {sections.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="inline-flex min-h-11 items-center px-3 whitespace-nowrap hover:text-teal-dark"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 gap-12">
          <section id="overview" aria-labelledby="overview-h" className="min-w-0 scroll-mt-36">
            <h2 id="overview-h" className="text-2xl">
              Get to know the school
            </h2>
            {inst.description && (
              <p className="mt-3 max-w-2xl text-[15px] leading-7">
                {inst.description} <span className="text-xs text-muted">(Institution description)</span>
              </p>
            )}
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                ['Education level', LEVEL_LABEL[selected.level]],
                ['Year groups', selected.gradeRange ?? 'Not published'],
                ['Day or boarding', MODE_LABEL[selected.mode]],
                ['Institution type', TYPE_LABEL[inst.type]],
                ['Teaching languages', languagesLabel(selected.teachingLanguages)],
                ['Programme', selected.programmeName],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[12px] bg-soft/70 px-4 py-3">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            {synthetic && (
              <div className="mt-5">
                <Notice tone="warn">
                  All facts and names on this page are fictional demonstration data. No accreditation, quality
                  or admission claim is made.
                </Notice>
              </div>
            )}
          </section>

          <section id="fees" aria-labelledby="fees-h" className="min-w-0 scroll-mt-36">
            <h2 id="fees-h" className="text-2xl">
              Fees & costs
            </h2>
            {!selected.period ? (
              <div className="mt-4">
                <Notice tone="warn">
                  No fee schedule is published for the current period. Ask the school for its full fee list.
                </Notice>
              </div>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">
                  For {selected.programmeName} at {selected.campus.name}, {selected.period.label}.
                  {!selected.period.isCurrent && (
                    <strong className="text-warn-ink">
                      {' '}
                      This is an earlier period; current fees are not published.
                    </strong>
                  )}
                </p>
                <div
                  className="mt-4 overflow-x-auto rounded-[12px] border border-line"
                  role="region"
                  aria-label="Fee items"
                  tabIndex={0}
                >
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <caption className="sr-only">Fee items for the selected option</caption>
                    <thead className="bg-soft/70 text-xs">
                      <tr>
                        <th scope="col" className="px-4 py-2">
                          Item
                        </th>
                        <th scope="col" className="px-4 py-2">
                          Amount
                        </th>
                        <th scope="col" className="px-4 py-2">
                          Applies
                        </th>
                        <th scope="col" className="px-4 py-2">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...cost.compulsory, ...cost.optional].map((line) => {
                        const item = selected.period!.feeItems.find((f) => f.id === line.feeItemId)!;
                        return (
                          <tr key={line.feeItemId} className="border-t border-line align-top">
                            <th scope="row" className="px-4 py-3 font-bold">
                              {line.label}
                              <span className="block text-xs font-normal text-muted">
                                {item.compulsory ? 'Compulsory' : 'Optional'}
                              </span>
                            </th>
                            <td className="px-4 py-3">
                              {line.amount ? (
                                line.amount.display
                              ) : (
                                <span className="font-bold text-warn-ink">Unknown</span>
                              )}
                            </td>
                            <td className="px-4 py-3">{RECURRENCE_LABEL[line.recurrence]}</td>
                            <td className="px-4 py-3">
                              <Pill tone={statusTone(line.status)}>{STATUS_LABEL[line.status]}</Pill>
                              <span className="mt-1 block text-xs">
                                <EvidenceNote evidence={item.evidence} on={on} />
                              </span>
                              {item.note && (
                                <span className="mt-1 block text-xs text-muted">{item.note}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 rounded-[12px] bg-[#f0f4ee] p-4 text-sm">
                  {cost.complete && cost.total ? (
                    <p>
                      <strong>
                        Compulsory total {RECURRENCE_LABEL[cost.recurrence]}: {cost.total.display}.
                      </strong>{' '}
                      Optional items are not included.
                    </p>
                  ) : (
                    <>
                      <p className="font-bold">The compulsory total is not confirmed.</p>
                      <ul className="mt-1 list-disc pl-5">
                        {cost.gaps.map((g) => (
                          <li key={g}>{costGapMessage(g)}.</li>
                        ))}
                      </ul>
                      <p className="mt-1 text-muted">
                        Known compulsory charges {RECURRENCE_LABEL[cost.recurrence]} add up to at least{' '}
                        {cost.knownSubtotal.display}. Missing fees are never counted as free.
                      </p>
                    </>
                  )}
                </div>
              </>
            )}
          </section>

          <section id="academics" aria-labelledby="academics-h" className="min-w-0 scroll-mt-36">
            <h2 id="academics-h" className="text-2xl">
              Academics
            </h2>
            <p className="mt-2 text-sm text-muted">
              Published entry requirements are minimums, not an admission probability. The school decides
              admission.
            </p>
            {selected.entryRequirements.length === 0 ? (
              <p className="mt-3 text-sm">
                No entry requirements are published. Ask the school what applies for your year or programme.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {selected.entryRequirements.map((er) => (
                  <li key={er.id} className="rounded-[12px] border border-line p-4 text-sm">
                    <p className="font-bold">
                      {er.appliesTo} · {er.qualificationSystem}
                    </p>
                    <p className="mt-1">{er.ruleText}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <Pill tone={statusTone(er.status)}>{STATUS_LABEL[er.status]}</Pill>
                      <EvidenceNote evidence={er.evidence} on={on} />
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="life" aria-labelledby="life-h" className="min-w-0 scroll-mt-36">
            <h2 id="life-h" className="text-2xl">
              School life
            </h2>
            {selected.supportFacts.length === 0 ? (
              <p className="mt-3 text-sm">
                No reviewed facts about learning support, meals, transport or safeguarding are published.
                These make good questions for a visit.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {selected.supportFacts.map((sf) => (
                  <li key={sf.id} className="rounded-[12px] border border-line p-4 text-sm">
                    <p className="font-bold capitalize">{sf.topic.replace('_', ' ')}</p>
                    <p className="mt-1">{sf.detail}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <Pill tone={statusTone(sf.status)}>{STATUS_LABEL[sf.status]}</Pill>
                      <EvidenceNote evidence={sf.evidence} on={on} />
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="location" aria-labelledby="location-h" className="min-w-0 scroll-mt-36">
            <h2 id="location-h" className="text-2xl">
              Location
            </h2>
            <dl className="mt-3 grid gap-2 text-sm">
              <div>
                <dt className="inline font-bold">Campus: </dt>
                <dd className="inline">{selected.campus.name}</dd>
              </div>
              <div>
                <dt className="inline font-bold">Area: </dt>
                <dd className="inline">{areaLabel(selected)}</dd>
              </div>
              {selected.campus.addressText && (
                <div>
                  <dt className="inline font-bold">Address: </dt>
                  <dd className="inline">{selected.campus.addressText}</dd>
                </div>
              )}
            </dl>
            <p className="mt-3 text-sm text-muted">
              Scour does not estimate travel times. Check the daily journey yourself before deciding.
            </p>
          </section>

          <section id="sources" aria-labelledby="sources-h" className="min-w-0 scroll-mt-36">
            <h2 id="sources-h" className="text-2xl">
              Sources & updates
            </h2>
            <p className="mt-2 text-sm text-muted">
              Published version {inst.version} of this institution; option version {selected.offeringVersion}.
              A school claim, a source check and a publication are separate events.
            </p>
            <ul className="mt-3 grid gap-3">
              {[...evidence.values()].map((e) => (
                <li key={e.id} className="rounded-[12px] border border-line p-4 text-sm">
                  <p className="font-bold">{e.source.title}</p>
                  <p className="text-muted">{e.summary}</p>
                  <p className="mt-1 text-xs">
                    Observed {formatDate(e.observedOn)} · Applies {formatDate(e.effectiveFrom)} –{' '}
                    {formatDate(e.effectiveTo)} · <EvidenceNote evidence={e} on={on} />
                  </p>
                </li>
              ))}
            </ul>
            <Link
              href={`/report?offering=${selected.offeringId}`}
              className="mt-3 inline-flex min-h-11 items-center font-bold text-teal-dark underline"
            >
              Report a fact that needs correction
            </Link>
          </section>
        </div>

        <aside
          aria-label="Cost and contact"
          className="h-fit rounded-[18px] border border-line bg-soft/50 p-5 lg:sticky lg:top-36"
        >
          <p className="text-xs text-muted">{headline.label}</p>
          <p className="font-heading text-3xl font-black">{headline.value}</p>
          {headline.note && <p className="mt-1 text-xs text-warn-ink">{headline.note}.</p>}
          <p className="mt-2 text-xs text-muted">Optional items such as transport are excluded.</p>
          <div className="mt-4 grid gap-2">
            <ContactAction routes={selected.campus.contacts} schoolName={inst.name} synthetic={synthetic} />
          </div>
          <p className="mt-4 border-l-4 border-teal bg-soft px-3 py-2 text-xs text-teal-dark">
            Confirm fees, places and entry requirements with the school before enrolling.
          </p>
          <div className="mt-4 flex items-center gap-3 text-xs text-muted">
            <GuideMark size={56} tile />A visit can help you see how a school fits your daily life.
          </div>
        </aside>
      </div>
    </main>
  );
}
