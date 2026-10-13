// Deterministic matching (BR02, BR04, BR06–BR10). Pure: no I/O, no React, no AI.
// Inputs are canonical needs plus published catalogue records; outputs are evidence-grouped results.
// Nothing about payment, sponsorship or profile richness is an input, so none can influence results (FR16).
import { isEvidenceCurrent, type OfferingRecord } from '../catalogue';
import { compareMoney, parseMajorAmount, type Money } from '../money';
import { SUPPORTED_CURRENCIES, type BudgetPeriod, type CanonicalNeeds, type NeedPriority } from '../needs';
import {
  costSummaryToJson,
  defaultCurrency,
  defaultRecurrence,
  summariseCost,
  type CostSummary,
  type CostSummaryJson,
} from './cost';

export const RULES_VERSION = 'matching-rules-2026-10-08.2';
/** Provisional, unvalidated ordering (BR09): see Docs/04-Development/Scour_Development_Plan.md. */
export const ORDERING_RULE_VERSION = 'provisional-ordering-2026-10-08.2';

export type NeedKey = 'level' | 'area' | 'budget' | 'mode' | 'institutionType' | 'teachingLanguage';
export type Outcome = 'met' | 'not_met' | 'unknown';

export interface ConstraintOutcome {
  need: NeedKey;
  priority: NeedPriority;
  outcome: Outcome;
  code: string;
  message: string;
  evidenceIds: string[];
}

export type Group = 'confirmed' | 'needs_confirmation' | 'excluded';

export interface Evaluation {
  record: OfferingRecord;
  group: Group;
  constraints: ConstraintOutcome[];
  cost: CostSummary;
}

const LEVEL_LABEL: Record<string, string> = {
  nursery: 'Nursery',
  primary: 'Primary',
  secondary: 'Secondary',
  tvet: 'TVET',
  university: 'University',
};
const PERIOD_LABEL: Record<BudgetPeriod, string> = { per_term: 'term', per_year: 'year' };

function evidenceIds(...items: ({ id: string } | null | undefined)[]): string[] {
  return items.filter((x): x is { id: string } => !!x).map((x) => x.id);
}

function essentialFactGap(
  r: OfferingRecord,
  criterion: 'level' | 'mode' | 'language',
  need: NeedKey,
  priority: NeedPriority,
  on: string,
): ConstraintOutcome | null {
  const fact = r.essentialFacts.find((f) => f.criterion === criterion);
  if (!fact || fact.status !== 'supported' || !isEvidenceCurrent(fact.evidence, on))
    return {
      need,
      priority,
      outcome: 'unknown',
      code: criterion + '_unconfirmed',
      message: 'Current reviewed ' + criterion + ' facts need confirmation',
      evidenceIds: fact?.evidence ? [fact.evidence.id] : [],
    };
  return null;
}

function evaluateLevel(needs: CanonicalNeeds, r: OfferingRecord, on: string): ConstraintOutcome | null {
  if (!needs.level) return null;
  const gap = essentialFactGap(r, 'level', 'level', 'essential', on);
  if (gap) return gap;
  const met = r.level === needs.level;
  return {
    need: 'level',
    priority: 'essential',
    outcome: met ? 'met' : 'not_met',
    code: met ? 'level_met' : 'level_different',
    message: met
      ? `${LEVEL_LABEL[r.level]} education`
      : `Offers ${LEVEL_LABEL[r.level]}, not ${LEVEL_LABEL[needs.level]}`,
    evidenceIds: [],
  };
}

function areaName(r: OfferingRecord): string {
  const a = r.campus.area;
  if (!a) return 'an unconfirmed location';
  return a.parent ? `${a.name}, ${a.parent.name}` : a.name;
}

function evaluateArea(needs: CanonicalNeeds, r: OfferingRecord, on: string): ConstraintOutcome | null {
  if (!needs.area || needs.area.kind === 'anywhere') return null;
  const wanted = needs.area.areaId;
  const area = r.campus.area;
  const ev = evidenceIds(r.campus.locationEvidence);
  const base = { need: 'area' as const, priority: 'essential' as const, evidenceIds: ev };
  if (!area || r.campus.locationStatus !== 'supported') {
    return {
      ...base,
      outcome: 'unknown',
      code: 'location_unknown',
      message: 'Campus location is not confirmed',
    };
  }
  if (!isEvidenceCurrent(r.campus.locationEvidence, on)) {
    return {
      ...base,
      outcome: 'unknown',
      code: 'location_stale',
      message: 'Campus location needs re-checking',
    };
  }
  if (area.id === wanted || area.id.startsWith(`${wanted}/`)) {
    return { ...base, outcome: 'met', code: 'area_met', message: `Located in ${areaName(r)}` };
  }
  if (wanted.startsWith(`${area.id}/`)) {
    // Known only at a broader level (e.g. "Kigali City" when Gasabo was asked): not confirmed, not excluded.
    return {
      ...base,
      outcome: 'unknown',
      code: 'location_imprecise',
      message: `Only known to be in ${area.name}; district not confirmed`,
    };
  }
  return { ...base, outcome: 'not_met', code: 'area_different', message: `Located in ${areaName(r)}` };
}

function evaluateMode(needs: CanonicalNeeds, r: OfferingRecord, on: string): ConstraintOutcome | null {
  if (!needs.mode || needs.mode === 'any') return null;
  const gap = essentialFactGap(r, 'mode', 'mode', needs.modePriority, on);
  if (gap) return gap;
  const met = r.mode === needs.mode || r.mode === 'day_and_boarding';
  const label = needs.mode === 'day' ? 'Day' : 'Boarding';
  return {
    need: 'mode',
    priority: needs.modePriority,
    outcome: met ? 'met' : 'not_met',
    code: met ? 'mode_met' : 'mode_different',
    message: met
      ? `${label} places${r.mode === 'day_and_boarding' ? ' (day and boarding offered)' : ''}`
      : `${r.mode === 'day' ? 'Day' : 'Boarding'} only`,
    evidenceIds: [],
  };
}

const TYPE_LABEL: Record<string, string> = {
  public: 'Public',
  government_aided: 'Government-aided',
  private: 'Private',
  international: 'International',
};

function evaluateType(needs: CanonicalNeeds, r: OfferingRecord, on: string): ConstraintOutcome | null {
  if (!needs.institutionTypes) return null;
  if (!isEvidenceCurrent(r.institution.identityEvidence, on))
    return {
      need: 'institutionType',
      priority: needs.institutionTypes.priority,
      outcome: 'unknown',
      code: 'type_unconfirmed',
      message: 'Current institution type needs confirmation',
      evidenceIds: evidenceIds(r.institution.identityEvidence),
    };
  const met = needs.institutionTypes.values.includes(r.institution.type);
  return {
    need: 'institutionType',
    priority: needs.institutionTypes.priority,
    outcome: met ? 'met' : 'not_met',
    code: met ? 'type_met' : 'type_different',
    message: `${TYPE_LABEL[r.institution.type]} institution`,
    evidenceIds: evidenceIds(r.institution.identityEvidence),
  };
}

const LANGUAGE_LABEL: Record<string, string> = {
  en: 'English',
  rw: 'Kinyarwanda',
  fr: 'French',
  sw: 'Kiswahili',
};

function evaluateLanguage(needs: CanonicalNeeds, r: OfferingRecord, on: string): ConstraintOutcome | null {
  if (!needs.teachingLanguage) return null;
  const gap = essentialFactGap(r, 'language', 'teachingLanguage', needs.teachingLanguage.priority, on);
  if (gap) return gap;
  const want = needs.teachingLanguage.value;
  const base = {
    need: 'teachingLanguage' as const,
    priority: needs.teachingLanguage.priority,
    evidenceIds: [],
  };
  if (r.teachingLanguages.length === 0) {
    return {
      ...base,
      outcome: 'unknown',
      code: 'language_unknown',
      message: 'Teaching language not published',
    };
  }
  const met = r.teachingLanguages.includes(want);
  return {
    ...base,
    outcome: met ? 'met' : 'not_met',
    code: met ? 'language_met' : 'language_different',
    message: met
      ? `Teaches in ${LANGUAGE_LABEL[want]}`
      : `Teaches in ${r.teachingLanguages.map((l) => LANGUAGE_LABEL[l] ?? l).join(' / ')}`,
  };
}

function budgetMoney(needs: CanonicalNeeds): Money | null {
  if (needs.budget?.kind !== 'limit') return null;
  const exponent = SUPPORTED_CURRENCIES[needs.budget.currency];
  return parseMajorAmount(needs.budget.amount, needs.budget.currency, exponent);
}

const GAP_MESSAGE: Record<string, string> = {
  no_applicable_period: 'No fee schedule is published for the current period',
  period_not_current: 'Fees shown are from an earlier period',
  fee_schedule_incomplete: 'The school has not confirmed every compulsory charge',
  amount_unknown: 'Some required fees are unknown',
  amount_disputed: 'A required fee is disputed',
  amount_conflicting: 'Sources disagree about a required fee',
  evidence_stale: 'Some fee evidence is out of date',
  different_recurrence: 'Some compulsory charges use a different period',
  different_currency: 'Fees use a different currency from your budget',
};

export function costGapMessage(gap: string): string {
  return GAP_MESSAGE[gap] ?? 'Fee information is incomplete';
}

function evaluateBudget(needs: CanonicalNeeds, cost: CostSummary): ConstraintOutcome | null {
  const budget = budgetMoney(needs);
  if (!budget) return null;
  const period = PERIOD_LABEL[cost.recurrence];
  const ids = cost.compulsory.map((l) => l.evidenceId).filter((x): x is string => !!x);
  const base = { need: 'budget' as const, priority: 'essential' as const, evidenceIds: ids };
  // Amounts are non-negative, so a known subtotal above budget proves the full total is above it too.
  if (compareMoney(cost.knownSubtotal, budget) > 0) {
    return {
      ...base,
      outcome: 'not_met',
      code: cost.complete ? 'over_budget' : 'over_budget_known_part',
      message: cost.complete
        ? `Compulsory total is above your ${period} budget`
        : `Known compulsory charges alone are above your ${period} budget`,
    };
  }
  if (!cost.complete) {
    return {
      ...base,
      outcome: 'unknown',
      code: 'affordability_unknown',
      message: costGapMessage(cost.gaps[0] ?? ''),
    };
  }
  // Exact equality passes (BR06).
  return { ...base, outcome: 'met', code: 'within_budget', message: `Fits your ${period} budget` };
}

export function evaluateOffering(needs: CanonicalNeeds, record: OfferingRecord, on: string): Evaluation {
  const recurrence: BudgetPeriod =
    needs.budget?.kind === 'limit' ? needs.budget.period : defaultRecurrence(record);
  const { currency, exponent } =
    needs.budget?.kind === 'limit'
      ? { currency: needs.budget.currency, exponent: SUPPORTED_CURRENCIES[needs.budget.currency] }
      : defaultCurrency(record);
  const cost = summariseCost(record, on, recurrence, currency, exponent);
  const constraints = [
    evaluateLevel(needs, record, on),
    evaluateArea(needs, record, on),
    evaluateMode(needs, record, on),
    evaluateType(needs, record, on),
    evaluateLanguage(needs, record, on),
    evaluateBudget(needs, cost),
  ].filter((c): c is ConstraintOutcome => c !== null);

  const essentials = constraints.filter((c) => c.priority === 'essential');
  const group: Group = essentials.some((c) => c.outcome === 'not_met')
    ? 'excluded'
    : essentials.some((c) => c.outcome === 'unknown')
      ? 'needs_confirmation'
      : 'confirmed';
  return { record, group, constraints, cost };
}

const nameKey = (r: OfferingRecord) => r.institution.name.normalize('NFKD').toLocaleLowerCase('en');

function byNameThenId(a: Evaluation, b: Evaluation): number {
  const n = nameKey(a.record).localeCompare(nameKey(b.record), 'en');
  if (n !== 0) return n;
  return a.record.offeringId < b.record.offeringId ? -1 : a.record.offeringId > b.record.offeringId ? 1 : 0;
}

/**
 * Provisional ordering: confirmed fits by comparable complete compulsory total (ascending), then name, then
 * offering ID. Needs-confirmation results are ordered by name/ID only — partial totals are never ranked.
 */
export function orderEvaluations(group: Group, items: Evaluation[]): Evaluation[] {
  const sorted = [...items];
  if (group === 'confirmed') {
    sorted.sort((a, b) => {
      const scopeA = [a.cost.currency, a.cost.recurrence, a.cost.complete ? 'complete' : 'incomplete'].join(
        ':',
      );
      const scopeB = [b.cost.currency, b.cost.recurrence, b.cost.complete ? 'complete' : 'incomplete'].join(
        ':',
      );
      if (scopeA !== scopeB) return scopeA < scopeB ? -1 : 1;
      const comparable =
        a.cost.complete &&
        b.cost.complete &&
        a.cost.currency === b.cost.currency &&
        a.cost.recurrence === b.cost.recurrence;
      if (comparable) {
        const c = compareMoney(a.cost.knownSubtotal, b.cost.knownSubtotal);
        if (c !== 0) return c;
      }
      return byNameThenId(a, b);
    });
  } else {
    sorted.sort(byNameThenId);
  }
  return sorted;
}

export interface ResultJson {
  offeringId: string;
  offeringVersion: number;
  institutionId: string;
  institutionVersion: number;
  slug: string;
  institutionName: string;
  institutionType: string;
  campusName: string;
  areaLabel: string;
  level: string;
  programmeName: string;
  mode: string;
  group: Group;
  constraints: ConstraintOutcome[];
  cost: CostSummaryJson;
  periodId: string | null;
  environment: 'synthetic' | 'production';
}

export function evaluationToJson(e: Evaluation): ResultJson {
  const r = e.record;
  return {
    offeringId: r.offeringId,
    offeringVersion: r.offeringVersion,
    institutionId: r.institution.id,
    institutionVersion: r.institution.version,
    slug: r.institution.slug,
    institutionName: r.institution.name,
    institutionType: r.institution.type,
    campusName: r.campus.name,
    areaLabel: areaName(r),
    level: r.level,
    programmeName: r.programmeName,
    mode: r.mode,
    group: e.group,
    constraints: e.constraints,
    cost: costSummaryToJson(e.cost),
    periodId: r.period?.id ?? null,
    environment: r.environment,
  };
}

export interface ExcludedReason {
  code: string;
  need: NeedKey;
  count: number;
}

/** Summary of known non-fits by their first failing essential need; never a dump of the catalogue. */
export function summariseExcluded(items: Evaluation[]): ExcludedReason[] {
  const counts = new Map<string, ExcludedReason>();
  for (const e of items) {
    const first = e.constraints.find((c) => c.priority === 'essential' && c.outcome === 'not_met');
    if (!first) continue;
    const key = `${first.need}:${first.code}`;
    const existing = counts.get(key);
    if (existing) existing.count += 1;
    else counts.set(key, { code: first.code, need: first.need, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
}
