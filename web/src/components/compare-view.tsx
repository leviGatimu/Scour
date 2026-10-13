'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import type { CompareColumn } from '@/domain/matching/compare';
import { api, describeFailure, type CompareResponse } from '@/lib/api';
import {
  LEVEL_LABEL,
  MODE_LABEL,
  PERIOD_WORD,
  STATUS_LABEL,
  TYPE_LABEL,
  costHeadline,
  formatDate,
  languagesLabel,
} from '@/lib/format';
import { comparison } from '@/lib/selection';
import { ButtonLink } from './ui/button';
import { GuideMark } from './ui/guide';
import { Notice } from './ui/notice';

const ISSUE_TEXT: Record<string, string> = {
  different_level: 'These options are for different education levels.',
  different_recurrence:
    'Costs are for different periods (term vs year). Totals are not ranked against each other.',
  different_currency: 'Costs are in different currencies. Scour does not convert them.',
  different_period: 'Fees come from different academic periods.',
  incomplete_totals: 'At least one compulsory total is not confirmed.',
};

type Row = { label: string; value: (c: CompareColumn) => ReactNode };

const ROWS: Row[] = [
  { label: 'Institution type', value: (c) => TYPE_LABEL[c.institutionType] },
  { label: 'Location', value: (c) => `${c.campusName} · ${c.areaLabel}` },
  {
    label: 'Level and years',
    value: (c) => `${LEVEL_LABEL[c.level]}${c.gradeRange ? ` · ${c.gradeRange}` : ''}`,
  },
  { label: 'Programme', value: (c) => c.programmeName },
  { label: 'Day or boarding', value: (c) => MODE_LABEL[c.mode] },
  { label: 'Teaching languages', value: (c) => languagesLabel(c.teachingLanguages) },
  {
    label: 'Fee period',
    value: (c) =>
      c.periodLabel ? `${c.periodLabel}${c.periodIsCurrent ? '' : ' (earlier period)'}` : 'Not published',
  },
  {
    label: 'Compulsory total',
    value: (c) => {
      const h = costHeadline(c.cost);
      return (
        <>
          <span className="font-bold">{h.value}</span>
          <span className="block text-xs text-muted">per {PERIOD_WORD[c.cost.recurrence]}</span>
          {h.note && <span className="block text-xs text-warn-ink">{h.note}</span>}
        </>
      );
    },
  },
  {
    label: 'Compulsory items',
    value: (c) => (
      <ul className="space-y-1">
        {c.cost.compulsory.map((l) => (
          <li key={l.feeItemId}>
            {l.label}: {l.amount ? l.amount.display : <strong className="text-warn-ink">unknown</strong>}
            {l.status !== 'supported' && (
              <span className="text-xs text-warn-ink"> ({STATUS_LABEL[l.status]})</span>
            )}
          </li>
        ))}
      </ul>
    ),
  },
  {
    label: 'Optional costs',
    value: (c) =>
      c.cost.optional.length
        ? c.cost.optional.map((l) => `${l.label}: ${l.amount?.display ?? 'unknown'}`).join('; ')
        : 'None published',
  },
  {
    label: 'Entry requirements',
    value: (c) =>
      c.entryRequirements.length
        ? c.entryRequirements
            .map((e) => `${e.appliesTo}: ${e.status === 'supported' ? e.ruleText : STATUS_LABEL[e.status]}`)
            .join(' ')
        : 'Not published',
  },
  {
    label: 'Support facts',
    value: (c) => (c.supportFacts.length ? c.supportFacts.map((s) => s.detail).join(' ') : 'Not published'),
  },
  {
    label: 'Fee evidence reviewed',
    value: (c) => (c.evidenceDates.length ? c.evidenceDates.map(formatDate).join(', ') : 'No evidence'),
  },
];

export function CompareView() {
  const selection = comparison.use();
  const ids = selection.map((s) => s.offeringId);
  const key = ids.join(',');
  const [data, setData] = useState<CompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ids.length === 0) return;
    const controller = new AbortController();
    api
      .compare(ids, controller.signal)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => {
        const f = describeFailure(err);
        if (!f.aborted) setError(f.message);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the selected IDs
  }, [key]);

  if (selection.length === 0) {
    return (
      <div className="rounded-[20px] border border-dashed border-[#c4d6cd] bg-[#f0f5ec] px-6 py-10 text-center">
        <GuideMark size={88} tile className="mx-auto" />
        <h2 className="mt-4 text-2xl">Choose at least two schools to compare.</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
          Use “Compare” on school cards or school pages. You can compare up to three.
        </p>
        <ButtonLink href="/schools" variant="primary" className="mt-4">
          Explore schools
        </ButtonLink>
      </div>
    );
  }

  if (error) {
    return (
      <Notice tone="error" role="alert" title="We couldn’t load the comparison">
        {error} Your selection is kept.
      </Notice>
    );
  }

  const columns = data && data.columns.length ? data.columns.filter((c) => ids.includes(c.offeringId)) : [];
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted" role="status">
        {selection.length} of 3 selected
      </p>
      {selection.length === 1 && (
        <Notice tone="info">Add another school to see the differences side by side.</Notice>
      )}
      {data?.unavailableIds.length ? (
        <Notice tone="warn">
          {data.unavailableIds.length === 1 ? 'One selected option is' : 'Some selected options are'} no
          longer published and cannot be compared.{' '}
          <button
            type="button"
            className="font-extrabold underline"
            onClick={() => data.unavailableIds.forEach((id) => comparison.remove(id))}
          >
            Remove from selection
          </button>
        </Notice>
      ) : null}
      {data && data.issues.length > 0 && columns.length > 1 && (
        <Notice tone="warn" title="Read these differences carefully">
          <ul className="list-disc pl-5">
            {data.issues.map((i) => (
              <li key={i}>{ISSUE_TEXT[i]}</li>
            ))}
          </ul>
        </Notice>
      )}
      {!data ? (
        <p role="status" className="text-sm text-muted">
          Loading comparison…
        </p>
      ) : (
        <div
          className="overflow-x-auto rounded-[16px] border border-line"
          role="region"
          aria-label="Comparison table, scrolls sideways on small screens"
          tabIndex={0}
        >
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Comparison of selected school options</caption>
            <thead className="bg-soft/70 align-top">
              <tr>
                <td className="w-44 px-4 py-3" />
                {columns.map((c) => (
                  <th key={c.offeringId} scope="col" className="px-4 py-3">
                    <Link
                      href={`/schools/${c.slug}?offering=${c.offeringId}`}
                      className="font-heading text-base font-black hover:underline"
                    >
                      {c.institutionName}
                    </Link>
                    {c.environment === 'synthetic' && (
                      <span className="block text-xs font-normal text-warn-ink">Fictional demo profile</span>
                    )}
                    <button
                      type="button"
                      onClick={() => comparison.remove(c.offeringId)}
                      className="mt-2 inline-flex min-h-9 items-center rounded-[10px] border border-line px-3 text-xs font-bold hover:bg-surface"
                    >
                      Remove<span className="sr-only"> {c.institutionName}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label} className="border-t border-line align-top">
                  <th scope="row" className="px-4 py-3 text-xs font-extrabold text-muted">
                    {row.label}
                  </th>
                  {columns.map((c) => (
                    <td key={c.offeringId} className="px-4 py-3">
                      {row.value(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
