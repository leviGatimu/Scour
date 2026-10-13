// The published catalogue read model, as returned by public.catalogue_offerings().
// Validated at the database boundary so the matching service only ever sees well-formed facts.
import { z } from 'zod';

export const EDUCATION_LEVELS = ['nursery', 'primary', 'secondary', 'tvet', 'university'] as const;
export const INSTITUTION_TYPES = ['public', 'government_aided', 'private', 'international'] as const;
export const STUDY_MODES = ['day', 'boarding', 'day_and_boarding'] as const;
export const FACT_STATUSES = ['supported', 'unknown', 'disputed', 'conflicting', 'not_applicable'] as const;
export const FEE_RECURRENCES = ['per_term', 'per_year', 'once'] as const;
export const TEACHING_LANGUAGES = ['en', 'rw', 'fr', 'sw'] as const;

export type EducationLevel = (typeof EDUCATION_LEVELS)[number];
export type InstitutionType = (typeof INSTITUTION_TYPES)[number];
export type StudyMode = (typeof STUDY_MODES)[number];
export type FactStatus = (typeof FACT_STATUSES)[number];
export type FeeRecurrence = (typeof FEE_RECURRENCES)[number];
export type TeachingLanguage = (typeof TEACHING_LANGUAGES)[number];

const isoDate = z.iso.date();

export const evidenceSchema = z.object({
  id: z.uuid(),
  summary: z.string(),
  observedOn: isoDate,
  reviewedOn: isoDate.nullable(),
  effectiveFrom: isoDate.nullable(),
  effectiveTo: isoDate.nullable(),
  reviewDueOn: isoDate.nullable(),
  source: z.object({
    id: z.uuid(),
    kind: z.enum(['school_submission', 'official_publication', 'government_dataset', 'synthetic_fixture']),
    title: z.string(),
    publisher: z.string().nullable(),
    rightsStatus: z.enum(['permitted', 'restricted', 'unknown', 'synthetic']),
  }),
});
export type Evidence = z.infer<typeof evidenceSchema>;

export const feeItemSchema = z.object({
  id: z.uuid(),
  category: z.string(),
  label: z.string(),
  compulsory: z.boolean(),
  amountMinor: z
    .string()
    .regex(/^\d{1,18}$/)
    .nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  currencyExponent: z.number().int().min(0).max(3),
  recurrence: z.enum(FEE_RECURRENCES),
  status: z.enum(FACT_STATUSES),
  note: z.string().nullable(),
  evidence: evidenceSchema.nullable(),
});
export type FeeItem = z.infer<typeof feeItemSchema>;

const areaSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['province', 'district']),
  parent: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export const offeringRecordSchema = z.object({
  offeringId: z.uuid(),
  offeringVersion: z.number().int().min(1),
  environment: z.enum(['synthetic', 'production']),
  institution: z.object({
    id: z.uuid(),
    slug: z.string(),
    name: z.string(),
    type: z.enum(INSTITUTION_TYPES),
    description: z.string().nullable(),
    version: z.number().int().min(1),
    identityEvidence: evidenceSchema.nullable(),
  }),
  campus: z.object({
    id: z.uuid(),
    name: z.string(),
    addressText: z.string().nullable(),
    locationStatus: z.enum(FACT_STATUSES),
    area: areaSchema.nullable(),
    locationEvidence: evidenceSchema.nullable(),
    contacts: z.array(
      z.object({
        id: z.uuid(),
        kind: z.enum(['phone', 'email', 'website']),
        label: z.string(),
        value: z.string(),
        reviewedOn: isoDate,
      }),
    ),
  }),
  essentialFacts: z
    .array(
      z.object({
        criterion: z.enum(['level', 'mode', 'language', 'programme']),
        status: z.enum(FACT_STATUSES),
        evidence: evidenceSchema.nullable(),
      }),
    )
    .default([]),
  level: z.enum(EDUCATION_LEVELS),
  programmeName: z.string(),
  gradeRange: z.string().nullable(),
  curriculum: z.string().nullable(),
  mode: z.enum(STUDY_MODES),
  teachingLanguages: z.array(z.string()),
  period: z
    .object({
      id: z.uuid(),
      label: z.string(),
      startsOn: isoDate,
      endsOn: isoDate,
      isCurrent: z.boolean(),
      feeScheduleStatus: z.enum(FACT_STATUSES),
      feeScheduleEvidence: evidenceSchema.nullable(),
      feeItems: z.array(feeItemSchema),
    })
    .nullable(),
  entryRequirements: z.array(
    z.object({
      id: z.uuid(),
      qualificationSystem: z.string(),
      appliesTo: z.string(),
      ruleText: z.string(),
      status: z.enum(FACT_STATUSES),
      evidence: evidenceSchema.nullable(),
    }),
  ),
  supportFacts: z.array(
    z.object({
      id: z.uuid(),
      topic: z.string(),
      detail: z.string(),
      status: z.enum(FACT_STATUSES),
      evidence: evidenceSchema.nullable(),
    }),
  ),
});
export type OfferingRecord = z.infer<typeof offeringRecordSchema>;

/** Evidence is current on `on` when its effective period has not ended and its review is not overdue. */
export function isEvidenceCurrent(evidence: Evidence | null, on: string): boolean {
  if (!evidence || !evidence.reviewedOn || evidence.reviewedOn > on || evidence.observedOn > on) return false;
  if (!['permitted', 'synthetic'].includes(evidence.source.rightsStatus)) return false;
  if (evidence.effectiveTo && evidence.effectiveTo < on) return false;
  if (evidence.reviewDueOn && evidence.reviewDueOn < on) return false;
  if (evidence.effectiveFrom && evidence.effectiveFrom > on) return false;
  return true;
}
