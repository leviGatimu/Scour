import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ContactAction } from '@/components/contact-action';
import { SelectionControls } from '@/components/selection-controls';
import { GuideMark } from '@/components/ui/guide';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Photo } from '@/components/ui/photo';
import { Pill } from '@/components/ui/pill';
import { isEvidenceCurrent, type Evidence, type OfferingRecord } from '@/domain/catalogue';
import { costSummaryToJson, defaultCurrency, defaultRecurrence, summariseCost } from '@/domain/matching/cost';
import { costGapMessage } from '@/domain/matching/evaluate';
import { CONTRACT_LABEL, deadlineText, salaryText, type PublicVacancy } from '@/domain/recruitment';
import { areaLabel } from '@/lib/card-data';
import { photoFor } from '@/lib/imagery';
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
import { publicDb } from '@/server/db/public-client';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const on = kigaliToday();
  const records = await fetchInstitutionOfferings(slug, on);
  return records.length ? { records, on } : null;
}

/** Open vacancies for the Careers section. A failure hides the list rather than the whole profile. */
async function careers(slug: string): Promise<PublicVacancy[] | null> {
  const { data, error } = await publicDb().rpc('public_vacancies', { p_institution_slug: slug, p_limit: 10 });
  return error ? null : ((data as PublicVacancy[] | null) ?? []);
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
      {current ? 'Reviewed' : 'Out of date: reviewed'}{' '}
      {formatDate(evidence.reviewedOn ?? evidence.observedOn)}
    </span>
  );
}

function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="min-w-0 scroll-mt-[140px]">
      <h2 id={`${id}-h`} className="text-[clamp(22px,2.2vw,28px)]">
        {title}
      </h2>
      {intro && <div className="mt-2 max-w-2xl text-sm leading-6 text-muted">{intro}</div>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const SECTIONS = [
  ['overview', 'Overview'],
  ['offerings', 'Offerings and requirements'],
  ['fees', 'Fees'],
  ['location', 'Location and contact'],
  ['careers', 'Careers'],
  ['sources', 'Sources'],
] as const;

export default async function SchoolPage({ params, searchParams }: PageProps<'/schools/[slug]'>) {
  const { slug } = await params;
  const { offering: offeringParam } = await searchParams;
  const data = await load(slug);
  if (!data) notFound();
  const { records, on } = data;
  const vacancies = await careers(slug);
  const selected: OfferingRecord = records.find((r) => r.offeringId === offeringParam) ?? records[0]!;
  const inst = selected.institution;
  const synthetic = selected.environment === 'synthetic';
  const { currency, exponent } = defaultCurrency(selected);
  const cost = costSummaryToJson(
    summariseCost(selected, on, defaultRecurrence(selected), currency, exponent),
  );
  const headline = costHeadline(cost);
  const introduceHref = `/schools/${inst.slug}/introduce?offering=${selected.offeringId}`;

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

  return (
    <div className="pb-24 lg:pb-16">
      <div className="bg-cream">
        <div className="container-page pt-5 pb-8 md:pb-10">
          <nav aria-label="Breadcrumb" className="text-xs">
            <ol className="flex flex-wrap items-center gap-1.5 text-muted">
              <li className="flex items-center gap-1.5">
                <Link href="/schools" className="font-bold text-teal-dark hover:underline">
                  Find a school
                </Link>
                <Icon name="next" className="size-3" />
              </li>
              <li aria-current="page" className="truncate">
                {inst.name}
              </li>
            </ol>
          </nav>
          <div className="mt-5 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                <Pill tone="teal">{TYPE_LABEL[inst.type]}</Pill>
                <Pill tone="neutral">{LEVEL_LABEL[selected.level]}</Pill>
                {synthetic && <Pill tone="warn">Fictional demo profile</Pill>}
              </div>
              <h1 className="mt-4 text-[clamp(32px,4.4vw,52px)] break-words">{inst.name}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted">
                <Icon name="pin" /> {areaLabel(selected)}
                <span aria-hidden>·</span> {MODE_LABEL[selected.mode]}
                <span aria-hidden>·</span> {selected.programmeName}
              </p>
              {inst.description && <p className="mt-4 max-w-xl text-[15px] leading-7">{inst.description}</p>}
              <div className="mt-6">
                <SelectionControls
                  option={{ offeringId: selected.offeringId, slug: inst.slug, name: inst.name }}
                />
              </div>
            </div>
            <Photo
              photo={photoFor(selected.level, inst.slug)}
              ratio="aspect-[16/10]"
              sizes="(min-width: 1024px) 520px, 100vw"
              priority
              label="Illustrative photo, not this school"
              className="rounded-[24px] shadow-[0_24px_60px_-36px_rgba(16,46,67,0.55)]"
            />
          </div>
        </div>
      </div>

      <nav
        aria-label="Profile sections"
        className="sticky top-[68px] z-20 border-b border-line bg-surface/95 backdrop-blur"
      >
        <ul className="relative container-page flex gap-1 overflow-x-auto text-[13px] font-bold">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="inline-flex min-h-12 items-center px-3 whitespace-nowrap text-muted hover:text-teal-dark"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container-page mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-14">
          {synthetic && (
            <Notice tone="warn">
              All facts and names on this page are fictional demonstration data. The photo is illustrative. No
              accreditation, quality or admission claim is made.
            </Notice>
          )}

          <Section id="overview" title="Overview">
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                ['Education level', LEVEL_LABEL[selected.level]],
                ['Year groups', selected.gradeRange ?? 'Not published'],
                ['Day or boarding', MODE_LABEL[selected.mode]],
                ['Institution type', TYPE_LABEL[inst.type]],
                ['Teaching languages', languagesLabel(selected.teachingLanguages)],
                ['Programme', selected.programmeName],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[14px] border border-line bg-field px-4 py-3">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="mt-0.5 font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-8 text-lg">School life</h3>
            {selected.supportFacts.length === 0 ? (
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                No reviewed facts about learning support, meals, transport or safeguarding are published.
                These make good questions for a visit.{' '}
                <Link href="/visit" className="font-bold text-teal-dark underline">
                  Prepare visit questions
                </Link>
              </p>
            ) : (
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {selected.supportFacts.map((sf) => (
                  <li key={sf.id} className="rounded-[14px] border border-line bg-field p-4 text-sm">
                    <p className="font-bold capitalize">{sf.topic.replace('_', ' ')}</p>
                    <p className="mt-1 leading-6">{sf.detail}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <Pill tone={statusTone(sf.status)}>{STATUS_LABEL[sf.status]}</Pill>
                      <EvidenceNote evidence={sf.evidence} on={on} />
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section
            id="offerings"
            title="Offerings and requirements"
            intro="Published entry requirements are minimums, not an admission probability. The school decides admission."
          >
            {records.length > 1 && (
              <div className="mb-6">
                <p className="text-sm font-bold">
                  This school has {records.length} published options. Facts on this page belong to the
                  selected one.
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {records.map((r) => {
                    const current = r.offeringId === selected.offeringId;
                    return (
                      <li key={r.offeringId}>
                        <Link
                          href={`/schools/${inst.slug}?offering=${r.offeringId}#offerings`}
                          aria-current={current ? 'true' : undefined}
                          className={`flex min-h-14 items-center justify-between gap-3 rounded-[14px] border px-4 py-2 text-sm ${current ? 'border-teal bg-soft' : 'border-line bg-field hover:border-teal'}`}
                        >
                          <span className="min-w-0">
                            <span className="block font-bold break-words">{r.programmeName}</span>
                            <span className="block text-xs text-muted">
                              {r.campus.name} · {LEVEL_LABEL[r.level]} · {MODE_LABEL[r.mode]}
                            </span>
                          </span>
                          {current ? <Icon name="check" className="text-teal-dark" /> : <Icon name="next" />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {selected.entryRequirements.length === 0 ? (
              <p className="text-sm leading-6">
                No entry requirements are published. Ask the school what applies for your year or programme.
              </p>
            ) : (
              <ul className="grid gap-3">
                {selected.entryRequirements.map((er) => (
                  <li key={er.id} className="rounded-[14px] border border-line bg-field p-4 text-sm">
                    <p className="font-bold">
                      {er.appliesTo} · {er.qualificationSystem}
                    </p>
                    <p className="mt-1 leading-6">{er.ruleText}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <Pill tone={statusTone(er.status)}>{STATUS_LABEL[er.status]}</Pill>
                      <EvidenceNote evidence={er.evidence} on={on} />
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section
            id="fees"
            title="Fees"
            intro={
              selected.period ? (
                <>
                  For {selected.programmeName} at {selected.campus.name}, {selected.period.label}.
                  {!selected.period.isCurrent && (
                    <strong className="text-warn-ink">
                      {' '}
                      This is an earlier period; current fees are not published.
                    </strong>
                  )}
                </>
              ) : undefined
            }
          >
            {!selected.period ? (
              <Notice tone="warn">
                No fee schedule is published for the current period. Ask the school for its full fee list.
              </Notice>
            ) : (
              <>
                <div
                  className="relative overflow-x-auto rounded-[14px] border border-line bg-field"
                  role="region"
                  aria-label="Fee items"
                  tabIndex={0}
                >
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <caption className="sr-only">Fee items for the selected option</caption>
                    <thead className="bg-soft text-xs text-teal-dark">
                      <tr>
                        <th scope="col" className="px-4 py-2.5">
                          Item
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          Amount
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          Applies
                        </th>
                        <th scope="col" className="px-4 py-2.5">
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
                            <td className="px-4 py-3 whitespace-nowrap">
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
                <div className="mt-4 rounded-[14px] bg-soft/70 p-4 text-sm leading-6">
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
          </Section>

          <Section id="location" title="Location and contact">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid content-start gap-3 rounded-[14px] border border-line bg-field p-4 text-sm">
                <dl className="grid gap-3">
                  <div>
                    <dt className="text-xs text-muted">Campus</dt>
                    <dd className="font-bold">{selected.campus.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Area</dt>
                    <dd className="font-bold">{areaLabel(selected)}</dd>
                  </div>
                  {selected.campus.addressText && (
                    <div>
                      <dt className="text-xs text-muted">Address</dt>
                      <dd className="font-bold">{selected.campus.addressText}</dd>
                    </div>
                  )}
                </dl>
                <p className="text-xs leading-5 text-muted">
                  Scour does not estimate travel times. Check the daily journey yourself before deciding.
                </p>
              </div>
              <div className="grid content-start gap-3 rounded-[14px] border border-line bg-field p-4 text-sm">
                <p className="font-bold">Contact the school directly</p>
                <p className="leading-6 text-muted">
                  These are the school&apos;s own reviewed contacts. Using them is not an enquiry through
                  Scour, so there is nothing to follow here afterwards.
                </p>
                <ContactAction
                  routes={selected.campus.contacts}
                  schoolName={inst.name}
                  synthetic={synthetic}
                />
              </div>
            </div>
          </Section>

          <Section id="careers" title="Careers">
            {vacancies === null ? (
              <p className="text-sm text-muted">Teaching vacancies could not be loaded right now.</p>
            ) : vacancies.length === 0 ? (
              <p className="text-sm text-muted">This school has no open teaching vacancies on Scour.</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {vacancies.map((v) => (
                  <li key={v.id}>
                    <Link
                      href={`/jobs/${v.id}`}
                      className="grid h-full gap-1 rounded-[14px] border border-line bg-field p-4 text-sm hover:border-teal"
                    >
                      <span className="font-bold break-words">{v.title}</span>
                      <span className="text-muted">
                        {v.subject} · {LEVEL_LABEL[v.level] ?? v.level} ·{' '}
                        {CONTRACT_LABEL[v.contract] ?? v.contract}
                      </span>
                      <span className="text-xs text-muted">
                        Pay: {salaryText(v.salary)} · Apply by {deadlineText(v.deadline)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/jobs"
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-teal-dark underline"
            >
              Explore all teaching jobs
            </Link>
          </Section>

          <Section
            id="sources"
            title="Sources"
            intro={
              <>
                Published version {inst.version} of this institution; option version{' '}
                {selected.offeringVersion}. A school claim, a source check and a publication are separate
                events.
              </>
            }
          >
            <ul className="grid gap-3">
              {[...evidence.values()].map((e) => (
                <li key={e.id} className="rounded-[14px] border border-line bg-field p-4 text-sm">
                  <p className="font-bold">{e.source.title}</p>
                  <p className="text-muted">{e.summary}</p>
                  <p className="mt-1 text-xs">
                    Observed {formatDate(e.observedOn)} · Applies {formatDate(e.effectiveFrom)} to{' '}
                    {formatDate(e.effectiveTo)} · <EvidenceNote evidence={e} on={on} />
                  </p>
                </li>
              ))}
            </ul>
            <Link
              href={`/report?offering=${selected.offeringId}`}
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-teal-dark underline"
            >
              Report a fact that needs correction
            </Link>
          </Section>
        </div>

        <aside aria-label="Cost and contact" className="hidden lg:block">
          <div className="sticky top-[140px] grid gap-4 rounded-[20px] border border-line bg-field p-6 shadow-[0_24px_50px_-40px_rgba(16,46,67,0.6)]">
            <div>
              <p className="text-xs text-muted">{headline.label}</p>
              <p className="font-heading text-[32px] leading-tight font-black">{headline.value}</p>
              {headline.note && <p className="mt-1 text-xs text-warn-ink">{headline.note}.</p>}
              <p className="mt-1 text-xs text-muted">Optional items such as transport are excluded.</p>
            </div>
            <Link
              href={introduceHref}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] bg-coral px-5 text-sm font-extrabold text-on-coral hover:bg-coral-hover"
            >
              Contact through Scour <Icon name="arrow" />
            </Link>
            <p className="-mt-1 text-xs leading-5 text-muted">
              Free for families. You review exactly what the school receives before anything is sent.
            </p>
            <a
              href="#location"
              className="text-center text-[13px] font-bold text-teal-dark underline-offset-4 hover:underline"
            >
              Or use the school&apos;s own contacts
            </a>
            <div className="flex items-center gap-3 border-t border-line pt-4 text-xs leading-5 text-muted">
              <GuideMark size={48} tile />
              Confirm fees, places and entry requirements with the school before enrolling.
            </div>
          </div>
        </aside>
      </div>

      {/* Phone counterpart of the desktop aside; only one of the two is displayed at any width. */}
      <aside
        aria-label="Cost and contact"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-field/95 px-4 py-3 backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[11px] text-muted">{headline.label}</p>
            <p className="truncate font-heading text-lg leading-tight font-black">{headline.value}</p>
          </div>
          <Link
            href={introduceHref}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[12px] bg-coral px-4 text-[13px] font-extrabold text-on-coral"
          >
            Contact through Scour
          </Link>
        </div>
      </aside>
    </div>
  );
}
