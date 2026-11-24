'use client';
import Link from 'next/link';
import { forwardRef } from 'react';
import type { SearchResponse } from '@/lib/api';
import { LEVEL_LABEL } from '@/lib/format';
import { OfferingCard } from '../offering-card';
import { Button } from '../ui/button';
import { GuideMark } from '../ui/guide';
import { Icon } from '../ui/icon';
import { Notice } from '../ui/notice';

const NEED_LABEL: Record<string, string> = {
  level: 'education level',
  area: 'area',
  budget: 'budget',
  mode: 'day or boarding',
  institutionType: 'type of institution',
  teachingLanguage: 'teaching language',
};

const EXCLUDED_LABEL: Record<string, string> = {
  area_different: 'are in a different area',
  mode_different: 'do not offer the day/boarding arrangement you need',
  over_budget: 'have a compulsory total above your budget',
  over_budget_known_part: 'have known compulsory charges above your budget',
  type_different: 'are a different type of institution',
  language_different: 'teach in a different language',
  level_different: 'offer a different level',
};

type ResultsResponse = Extract<SearchResponse, { status: 'results' }>;

export const SearchResults = forwardRef<
  HTMLHeadingElement,
  { response: SearchResponse; onAcknowledge: () => void; onEdit: () => void }
>(function SearchResults({ response, onAcknowledge, onEdit }, headingRef) {
  if (response.status === 'needs_clarification') {
    return (
      <section aria-labelledby="results-heading" className="rounded-[18px] border border-line bg-field p-6">
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-2xl">
          A few details first.
        </h2>
        <p className="mt-2 text-sm text-muted">
          We don’t guess essentials. Please choose: {response.missing.map((m) => NEED_LABEL[m]).join(', ')}.
          The fields are marked below.
        </p>
        <Button className="mt-4" variant="teal" onClick={onEdit}>
          Go to the missing details
        </Button>
      </section>
    );
  }

  if (response.status === 'needs_acknowledgement') {
    return (
      <section
        aria-labelledby="results-heading"
        className="rounded-[18px] border border-[#d9a441] bg-warn-bg/60 p-6"
      >
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-2xl">
          Some of your needs can’t be checked yet.
        </h2>
        <p className="mt-2 text-sm">Scour has no reviewed facts for:</p>
        <ul className="mt-2 list-disc pl-6 text-sm font-bold">
          {response.unassessedNeeds.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          We can show options for the needs we <em>can</em> check. These needs will stay listed as not
          assessed — ask the school about them.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={onAcknowledge}>
            Show matches for the needs we can check
          </Button>
          <Button onClick={onEdit}>Edit my needs</Button>
        </div>
      </section>
    );
  }

  if (response.status === 'no_coverage') {
    return (
      <section
        aria-labelledby="results-heading"
        className="rounded-[18px] border border-line bg-field p-6 text-center"
      >
        <GuideMark size={80} tile className="mx-auto" />
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="mt-4 text-2xl">
          Scour doesn’t cover this yet.
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
          There are no published{' '}
          {response.needs.level ? LEVEL_LABEL[response.needs.level]?.toLowerCase() : ''} options for this area
          in Scour’s catalogue. That does not mean there are no schools there — only that we have no reviewed
          facts yet.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button onClick={onEdit}>Change area or level</Button>
          <Link
            href="/coverage"
            className="inline-flex min-h-11 items-center px-3 text-sm font-extrabold text-teal-dark hover:underline"
          >
            See what Scour covers
          </Link>
        </div>
      </section>
    );
  }

  return <Groups response={response} ref={headingRef} onEdit={onEdit} />;
});

const Groups = forwardRef<HTMLHeadingElement, { response: ResultsResponse; onEdit: () => void }>(
  function Groups({ response, onEdit }, headingRef) {
    const { groups, counts } = response;
    const any = counts.confirmed + counts.needsConfirmation > 0;
    const heading = !any
      ? 'No option meets every need we can check.'
      : counts.confirmed > 0
        ? `${counts.confirmed} ${counts.confirmed === 1 ? 'option meets' : 'options meet'} ${response.partial ? 'the needs we could check' : 'your needs'}.`
        : 'No confirmed fit yet, but some options are worth checking.';

    return (
      <section aria-labelledby="results-heading">
        <p className="text-xs font-extrabold text-teal-dark">Your options, made clearer</p>
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="mt-1 text-[clamp(24px,3vw,34px)]">
          {heading}
        </h2>
        <p className="mt-2 text-xs text-muted">
          Checked:{' '}
          {response.evaluatedNeeds
            .map((n) => NEED_LABEL[n.need] + (n.priority === 'preference' ? ' (preference)' : ''))
            .join(', ') || 'no specific needs'}
          . Confirmed options are ordered by known compulsory cost, then name (provisional rule{' '}
          {response.orderingRuleVersion}). This is not a quality score or an admission guarantee.
        </p>
        {response.partial && (
          <div className="mt-4">
            <Notice tone="warn" title="Partial check">
              Not assessed: {response.unassessedNeeds.join('; ')}. Ask schools about these directly.
            </Notice>
          </div>
        )}
        {response.truncated && (
          <div className="mt-4">
            <Notice tone="info">
              Many options matched. Showing the first{' '}
              {groups.confirmed.length + groups.needsConfirmation.length}; narrow your area or level to see
              the rest.
            </Notice>
          </div>
        )}

        {groups.confirmed.length > 0 && (
          <div className="mt-6">
            <h3 className="sr-only">Confirmed for the needs we checked</h3>
            <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {groups.confirmed.map((r) => (
                <OfferingCard key={r.offeringId} data={r} />
              ))}
            </div>
          </div>
        )}

        {groups.needsConfirmation.length > 0 && (
          <div className="mt-10 border-t border-line pt-8">
            <h3 className="text-xl">Worth checking, with facts still missing.</h3>
            <p className="mt-1 text-sm text-muted">
              {counts.needsConfirmation} {counts.needsConfirmation === 1 ? 'option has' : 'options have'} no
              known conflict with your essentials, but at least one needed fact is unknown, out of date or
              disputed. They are not confirmed matches.
            </p>
            <div className="mt-5 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {groups.needsConfirmation.map((r) => (
                <OfferingCard key={r.offeringId} data={r} />
              ))}
            </div>
          </div>
        )}

        {groups.excluded.total > 0 && (
          <div className="mt-10 rounded-[16px] bg-soft/60 p-5">
            <h3 className="text-lg">Not shown: {groups.excluded.total} that don’t fit</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {groups.excluded.reasons.map((r) => (
                <li key={`${r.need}:${r.code}`}>
                  {r.count} {EXCLUDED_LABEL[r.code] ?? `do not meet your ${NEED_LABEL[r.need]}`}.
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">
              We never widen your area or raise your budget for you.{' '}
              <button type="button" onClick={onEdit} className="font-extrabold text-teal-dark underline">
                Change your needs
              </button>{' '}
              if you want to see more.
            </p>
          </div>
        )}

        {!any && groups.excluded.total === 0 && (
          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            <Icon name="info" /> No options were evaluated.
          </p>
        )}
      </section>
    );
  },
);
