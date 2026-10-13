// Compulsory cost evaluation (BR06). A total is "complete" only when every compulsory charge for the
// applicable period is known, current, in the same currency and recurrence, and the fee list itself is
// confirmed complete. Anything else yields an incomplete summary with a lower-bound known subtotal.
import { isEvidenceCurrent, type FeeItem, type FeeRecurrence, type OfferingRecord } from '../catalogue';
import { addMoney, moneyFromMinorString, moneyToJson, zero, type Money, type MoneyJson } from '../money';
import type { BudgetPeriod } from '../needs';

export type CostGap =
  | 'no_applicable_period'
  | 'period_not_current'
  | 'fee_schedule_incomplete'
  | 'amount_unknown'
  | 'amount_disputed'
  | 'amount_conflicting'
  | 'evidence_stale'
  | 'different_recurrence'
  | 'different_currency';

export interface CostLine {
  feeItemId: string;
  label: string;
  category: string;
  recurrence: FeeRecurrence;
  status: FeeItem['status'];
  amount: Money | null;
  evidenceId: string | null;
  /** Why this compulsory line cannot be counted in a confirmed total, if it cannot. */
  gap: CostGap | null;
}

export interface CostSummary {
  recurrence: BudgetPeriod;
  currency: string;
  exponent: number;
  /** Sum of compulsory lines that can be counted; a lower bound when the summary is incomplete. */
  knownSubtotal: Money;
  complete: boolean;
  gaps: CostGap[];
  compulsory: CostLine[];
  optional: CostLine[];
  periodLabel: string | null;
}

function lineFor(item: FeeItem, recurrence: BudgetPeriod, currency: string, on: string): CostLine {
  const amount =
    item.amountMinor === null
      ? null
      : moneyFromMinorString(item.amountMinor, item.currency, item.currencyExponent);
  let gap: CostGap | null = null;
  if (item.status === 'unknown') gap = 'amount_unknown';
  else if (item.status === 'disputed') gap = 'amount_disputed';
  else if (item.status === 'conflicting') gap = 'amount_conflicting';
  else if (!isEvidenceCurrent(item.evidence, on)) gap = 'evidence_stale';
  else if (item.currency !== currency) gap = 'different_currency';
  else if (item.recurrence !== recurrence) gap = 'different_recurrence';
  return {
    feeItemId: item.id,
    label: item.label,
    category: item.category,
    recurrence: item.recurrence,
    status: item.status,
    amount,
    evidenceId: item.evidence?.id ?? null,
    gap,
  };
}

/** The recurrence a card shows when the visitor stated no budget: the tuition line's, else per term. */
export function defaultRecurrence(record: OfferingRecord): BudgetPeriod {
  const tuition = record.period?.feeItems.find((f) => f.compulsory && f.category === 'tuition');
  return tuition?.recurrence === 'per_year' ? 'per_year' : 'per_term';
}

export function defaultCurrency(record: OfferingRecord): { currency: string; exponent: number } {
  const first = record.period?.feeItems.find((f) => f.compulsory) ?? record.period?.feeItems[0];
  return first
    ? { currency: first.currency, exponent: first.currencyExponent }
    : { currency: 'RWF', exponent: 0 };
}

export function summariseCost(
  record: OfferingRecord,
  on: string,
  recurrence: BudgetPeriod,
  currency: string,
  exponent: number,
): CostSummary {
  const gaps = new Set<CostGap>();
  const period = record.period;
  if (!period) {
    return {
      recurrence,
      currency,
      exponent,
      knownSubtotal: zero(currency, exponent),
      complete: false,
      gaps: ['no_applicable_period'],
      compulsory: [],
      optional: [],
      periodLabel: null,
    };
  }
  const applicable = period.isCurrent && period.startsOn <= on && period.endsOn >= on;
  if (!applicable) gaps.add('period_not_current');
  if (period.feeScheduleStatus !== 'supported' || !isEvidenceCurrent(period.feeScheduleEvidence, on)) {
    gaps.add('fee_schedule_incomplete');
  }

  const compulsory: CostLine[] = [];
  const optional: CostLine[] = [];
  let knownSubtotal = zero(currency, exponent);
  for (const item of period.feeItems) {
    if (item.status === 'not_applicable') continue;
    const line = lineFor(item, recurrence, currency, on);
    if (!item.compulsory) {
      optional.push(line);
      continue;
    }
    compulsory.push(line);
    if (line.gap) gaps.add(line.gap);
    // Only current, supported, same-currency, same-recurrence amounts count toward the subtotal.
    else if (line.amount && applicable) knownSubtotal = addMoney(knownSubtotal, line.amount);
  }
  if (compulsory.length === 0) gaps.add('fee_schedule_incomplete');

  return {
    recurrence,
    currency,
    exponent,
    knownSubtotal,
    complete: gaps.size === 0,
    gaps: [...gaps],
    compulsory,
    optional,
    periodLabel: period.label,
  };
}

export interface CostLineJson {
  feeItemId: string;
  label: string;
  category: string;
  recurrence: FeeRecurrence;
  status: FeeItem['status'];
  amount: MoneyJson | null;
  evidenceId: string | null;
  gap: CostGap | null;
}

export interface CostSummaryJson {
  recurrence: BudgetPeriod;
  currency: string;
  complete: boolean;
  /** Present only when complete. */
  total: MoneyJson | null;
  knownSubtotal: MoneyJson;
  gaps: CostGap[];
  compulsory: CostLineJson[];
  optional: CostLineJson[];
  periodLabel: string | null;
}

const lineToJson = (l: CostLine): CostLineJson => ({ ...l, amount: l.amount ? moneyToJson(l.amount) : null });

export function costSummaryToJson(s: CostSummary): CostSummaryJson {
  return {
    recurrence: s.recurrence,
    currency: s.currency,
    complete: s.complete,
    total: s.complete ? moneyToJson(s.knownSubtotal) : null,
    knownSubtotal: moneyToJson(s.knownSubtotal),
    gaps: s.gaps,
    compulsory: s.compulsory.map(lineToJson),
    optional: s.optional.map(lineToJson),
    periodLabel: s.periodLabel,
  };
}
