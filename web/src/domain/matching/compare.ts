// Comparison of up to three offerings (FR07). Uses the same cost rules as search; never ranks incomparable totals.
import type { OfferingRecord } from '../catalogue';
import type { BudgetPeriod } from '../needs';
import {
  costSummaryToJson,
  defaultCurrency,
  defaultRecurrence,
  summariseCost,
  type CostSummaryJson,
} from './cost';

export const MAX_COMPARE = 3;

export type CompatibilityIssue =
  | 'different_level'
  | 'different_recurrence'
  | 'different_currency'
  | 'different_period'
  | 'incomplete_totals';

export interface CompareColumn {
  offeringId: string;
  offeringVersion: number;
  institutionVersion: number;
  slug: string;
  institutionName: string;
  institutionType: string;
  campusName: string;
  areaLabel: string;
  level: string;
  programmeName: string;
  gradeRange: string | null;
  mode: string;
  teachingLanguages: string[];
  periodLabel: string | null;
  periodIsCurrent: boolean | null;
  cost: CostSummaryJson;
  entryRequirements: OfferingRecord['entryRequirements'];
  supportFacts: OfferingRecord['supportFacts'];
  evidenceDates: string[];
  environment: 'synthetic' | 'production';
}

export interface Comparison {
  columns: CompareColumn[];
  /** Missing IDs: not published, withdrawn, or never existed. Reported, not silently dropped. */
  unavailableIds: string[];
  issues: CompatibilityIssue[];
  totalsComparable: boolean;
}

export function compareOfferings(
  requestedIds: readonly string[],
  records: readonly OfferingRecord[],
  on: string,
  preferredRecurrence?: BudgetPeriod,
): Comparison {
  const byId = new Map(records.map((r) => [r.offeringId, r]));
  const ordered = requestedIds.map((id) => byId.get(id)).filter((r): r is OfferingRecord => !!r);
  const unavailableIds = requestedIds.filter((id) => !byId.has(id));

  const columns: CompareColumn[] = ordered.map((r) => {
    const recurrence = preferredRecurrence ?? defaultRecurrence(r);
    const { currency, exponent } = defaultCurrency(r);
    const cost = costSummaryToJson(summariseCost(r, on, recurrence, currency, exponent));
    const area = r.campus.area;
    const evidenceDates = [
      ...new Set(
        (r.period?.feeItems ?? [])
          .map((f) => f.evidence?.reviewedOn ?? f.evidence?.observedOn)
          .filter((d): d is string => !!d),
      ),
    ].sort();
    return {
      offeringId: r.offeringId,
      offeringVersion: r.offeringVersion,
      institutionVersion: r.institution.version,
      slug: r.institution.slug,
      institutionName: r.institution.name,
      institutionType: r.institution.type,
      campusName: r.campus.name,
      areaLabel: area
        ? area.parent
          ? `${area.name}, ${area.parent.name}`
          : area.name
        : 'Location not confirmed',
      level: r.level,
      programmeName: r.programmeName,
      gradeRange: r.gradeRange,
      mode: r.mode,
      teachingLanguages: r.teachingLanguages,
      periodLabel: r.period?.label ?? null,
      periodIsCurrent: r.period ? r.period.isCurrent : null,
      cost,
      entryRequirements: r.entryRequirements,
      supportFacts: r.supportFacts,
      evidenceDates,
      environment: r.environment,
    };
  });

  const issues = new Set<CompatibilityIssue>();
  const distinct = <T>(xs: T[]) => new Set(xs).size > 1;
  if (distinct(columns.map((c) => c.level))) issues.add('different_level');
  if (distinct(columns.map((c) => c.cost.recurrence))) issues.add('different_recurrence');
  if (distinct(columns.map((c) => c.cost.currency))) issues.add('different_currency');
  if (distinct(columns.map((c) => c.periodLabel))) issues.add('different_period');
  if (columns.some((c) => !c.cost.complete)) issues.add('incomplete_totals');

  return {
    columns,
    unavailableIds,
    issues: [...issues],
    totalsComparable:
      columns.length > 1 &&
      !issues.has('different_recurrence') &&
      !issues.has('different_currency') &&
      !issues.has('incomplete_totals'),
  };
}
