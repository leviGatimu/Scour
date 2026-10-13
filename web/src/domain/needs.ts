// Canonical needs: the single typed request that guided search, the basic request reader and any future AI
// extractor must all produce. Matching only ever sees this shape (FR02, BR02).
import { z } from 'zod';
import { EDUCATION_LEVELS, INSTITUTION_TYPES, TEACHING_LANGUAGES } from './catalogue';

export const NEED_PRIORITIES = ['essential', 'preference'] as const;
export type NeedPriority = (typeof NEED_PRIORITIES)[number];

export const BUDGET_PERIODS = ['per_term', 'per_year'] as const;
export type BudgetPeriod = (typeof BUDGET_PERIODS)[number];

export const SUPPORTED_CURRENCIES = { RWF: 0, USD: 2 } as const;
export type SupportedCurrency = keyof typeof SUPPORTED_CURRENCIES;

export const MAX_UNSUPPORTED_NEEDS = 8;
export const MAX_UNSUPPORTED_NEED_LENGTH = 200;

const areaNeed = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('area'),
    areaId: z
      .string()
      .regex(/^[a-z0-9-]+(\/[a-z0-9-]+)?$/)
      .max(80),
  }),
  z.object({ kind: z.literal('anywhere') }),
]);

const budgetNeed = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('limit'),
    // Major units as a decimal string, e.g. "250000". Parsed exactly by the matching service.
    amount: z.string().regex(/^\d{1,15}(\.\d{1,3})?$/),
    currency: z.enum(Object.keys(SUPPORTED_CURRENCIES) as [SupportedCurrency, ...SupportedCurrency[]]),
    period: z.enum(BUDGET_PERIODS),
  }),
  z.object({ kind: z.literal('any') }),
]);

export const canonicalNeedsSchema = z
  .object({
    needsVersion: z.number().int().min(1).max(1_000_000),
    level: z.enum(EDUCATION_LEVELS).nullable(),
    area: areaNeed.nullable(),
    budget: budgetNeed.nullable(),
    mode: z.enum(['day', 'boarding', 'any']).nullable(),
    institutionTypes: z
      .object({ values: z.array(z.enum(INSTITUTION_TYPES)).min(1).max(4), priority: z.enum(NEED_PRIORITIES) })
      .nullable(),
    teachingLanguage: z
      .object({ value: z.enum(TEACHING_LANGUAGES), priority: z.enum(NEED_PRIORITIES) })
      .nullable(),
    modePriority: z.enum(NEED_PRIORITIES).default('essential'),
    /** Needs Scour cannot check yet. They stay visible and are never treated as met. */
    unsupportedNeeds: z
      .array(z.string().trim().min(1).max(MAX_UNSUPPORTED_NEED_LENGTH))
      .max(MAX_UNSUPPORTED_NEEDS)
      .default([]),
    /**
     * Explicit user consent to evaluate only the supported needs. Valid only for the exact needsVersion it
     * names; any edit creates a new version and invalidates it. Never inferred from a model or URL flag.
     */
    partialAcknowledgedForVersion: z.number().int().min(1).nullable().default(null),
  })
  .strict();

export type CanonicalNeeds = z.infer<typeof canonicalNeedsSchema>;

export type ClarificationField = 'level' | 'area' | 'budget' | 'mode';

/** Essential details that must be stated (or explicitly set to "any") before matching (BR01, FR03). */
export function missingEssentials(needs: CanonicalNeeds): ClarificationField[] {
  const missing: ClarificationField[] = [];
  if (!needs.level) missing.push('level');
  if (!needs.area) missing.push('area');
  if (!needs.budget) missing.push('budget');
  if (!needs.mode) missing.push('mode');
  return missing;
}

export function partialAcknowledged(needs: CanonicalNeeds): boolean {
  return needs.partialAcknowledgedForVersion === needs.needsVersion;
}

export function emptyNeeds(needsVersion = 1): CanonicalNeeds {
  return {
    needsVersion,
    level: null,
    area: null,
    budget: null,
    mode: null,
    institutionTypes: null,
    teachingLanguage: null,
    modePriority: 'essential',
    unsupportedNeeds: [],
    partialAcknowledgedForVersion: null,
  };
}

/** Stable comparison used to detect real edits (which must bump needsVersion and drop acknowledgement). */
export function needsContentKey(needs: CanonicalNeeds): string {
  const { needsVersion: _v, partialAcknowledgedForVersion: _a, ...content } = needs;
  return stableStringify(content);
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}
