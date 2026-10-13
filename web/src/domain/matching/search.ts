// Search orchestration over already-fetched candidates. Decides the response state honestly:
// clarification, partial-scope acknowledgement, no coverage, or evidence-grouped results.
import type { OfferingRecord } from '../catalogue';
import {
  SUPPORTED_CURRENCIES,
  missingEssentials,
  partialAcknowledged,
  type CanonicalNeeds,
  type ClarificationField,
} from '../needs';
import { parseMajorAmount } from '../money';
import {
  ORDERING_RULE_VERSION,
  RULES_VERSION,
  evaluateOffering,
  evaluationToJson,
  orderEvaluations,
  summariseExcluded,
  type ExcludedReason,
  type NeedKey,
  type ResultJson,
} from './evaluate';

export const MAX_RESULTS_PER_GROUP = 60;

export interface FieldError {
  field: string;
  message: string;
}

/** Semantic validation beyond the schema: values must be ones the service can actually evaluate. */
export function validateNeeds(needs: CanonicalNeeds, knownAreaIds: ReadonlySet<string>): FieldError[] {
  const errors: FieldError[] = [];
  if (needs.area?.kind === 'area' && !knownAreaIds.has(needs.area.areaId)) {
    errors.push({ field: 'area', message: 'Choose an area from the list.' });
  }
  if (needs.budget?.kind === 'limit') {
    const exponent = SUPPORTED_CURRENCIES[needs.budget.currency];
    if (!parseMajorAmount(needs.budget.amount, needs.budget.currency, exponent)) {
      errors.push({
        field: 'budget',
        message:
          exponent === 0
            ? `Enter a whole number of ${needs.budget.currency}.`
            : `Enter an amount with at most ${exponent} decimal places.`,
      });
    }
  }
  // A stale partial acknowledgement is not a user error: partialAcknowledged() ignores it.
  return errors;
}

export interface EvaluatedNeed {
  need: NeedKey;
  priority: 'essential' | 'preference';
}

export function evaluatedNeeds(needs: CanonicalNeeds): EvaluatedNeed[] {
  const out: EvaluatedNeed[] = [];
  if (needs.level) out.push({ need: 'level', priority: 'essential' });
  if (needs.area?.kind === 'area') out.push({ need: 'area', priority: 'essential' });
  if (needs.budget?.kind === 'limit') out.push({ need: 'budget', priority: 'essential' });
  if (needs.mode && needs.mode !== 'any') out.push({ need: 'mode', priority: needs.modePriority });
  if (needs.institutionTypes)
    out.push({ need: 'institutionType', priority: needs.institutionTypes.priority });
  if (needs.teachingLanguage)
    out.push({ need: 'teachingLanguage', priority: needs.teachingLanguage.priority });
  return out;
}

interface Common {
  needsVersion: number;
  needs: CanonicalNeeds;
  rulesVersion: string;
  orderingRuleVersion: string;
  evaluatedOn: string;
}

export type SearchOutcome =
  | (Common & { status: 'needs_clarification'; missing: ClarificationField[] })
  | (Common & { status: 'needs_acknowledgement'; unassessedNeeds: string[] })
  | (Common & { status: 'no_coverage' })
  | (Common & {
      status: 'results';
      partial: boolean;
      unassessedNeeds: string[];
      evaluatedNeeds: EvaluatedNeed[];
      groups: {
        confirmed: ResultJson[];
        needsConfirmation: ResultJson[];
        excluded: { total: number; reasons: ExcludedReason[] };
      };
      counts: { confirmed: number; needsConfirmation: number; excluded: number; candidates: number };
      truncated: boolean;
    });

/**
 * @param candidates published records already narrowed to the requested level/area scope.
 * @param candidatesTruncated true when the database bound cut off candidates; reported, never hidden.
 */
export function runSearch(
  needs: CanonicalNeeds,
  candidates: readonly OfferingRecord[],
  on: string,
  candidatesTruncated = false,
): SearchOutcome {
  const common: Common = {
    needsVersion: needs.needsVersion,
    needs,
    rulesVersion: RULES_VERSION,
    orderingRuleVersion: ORDERING_RULE_VERSION,
    evaluatedOn: on,
  };
  const missing = missingEssentials(needs);
  if (missing.length > 0) return { ...common, status: 'needs_clarification', missing };
  if (needs.unsupportedNeeds.length > 0 && !partialAcknowledged(needs)) {
    return { ...common, status: 'needs_acknowledgement', unassessedNeeds: needs.unsupportedNeeds };
  }
  if (candidates.length === 0) return { ...common, status: 'no_coverage' };

  const evaluations = candidates.map((r) => evaluateOffering(needs, r, on));
  const confirmed = orderEvaluations(
    'confirmed',
    evaluations.filter((e) => e.group === 'confirmed'),
  );
  const needsConfirmation = orderEvaluations(
    'needs_confirmation',
    evaluations.filter((e) => e.group === 'needs_confirmation'),
  );
  const excluded = evaluations.filter((e) => e.group === 'excluded');
  const truncated =
    candidatesTruncated ||
    confirmed.length > MAX_RESULTS_PER_GROUP ||
    needsConfirmation.length > MAX_RESULTS_PER_GROUP;

  return {
    ...common,
    status: 'results',
    partial: needs.unsupportedNeeds.length > 0,
    unassessedNeeds: needs.unsupportedNeeds,
    evaluatedNeeds: evaluatedNeeds(needs),
    groups: {
      confirmed: confirmed.slice(0, MAX_RESULTS_PER_GROUP).map(evaluationToJson),
      needsConfirmation: needsConfirmation.slice(0, MAX_RESULTS_PER_GROUP).map(evaluationToJson),
      excluded: { total: excluded.length, reasons: summariseExcluded(excluded) },
    },
    counts: {
      confirmed: confirmed.length,
      needsConfirmation: needsConfirmation.length,
      excluded: excluded.length,
      candidates: candidates.length,
    },
    truncated,
  };
}
