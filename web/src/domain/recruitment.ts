import { z } from 'zod';

export const APPLICATION_CONSENT_VERSION = 'application-sharing-2026-10-13';
const LEVEL = z.enum(['nursery', 'primary', 'secondary', 'tvet', 'university']);
const minor = z.string().regex(/^[0-9]{1,12}$/, 'Enter a whole amount without separators.');

export const profileSchema = z
  .object({
    expectedVersion: z.number().int().min(1).nullable(),
    profile: z
      .object({
        displayName: z.string().trim().min(2, 'Enter your name.').max(120),
        headline: z.string().trim().max(200).nullable(),
        subjects: z.array(z.string().trim().min(2).max(60)).min(1, 'Add at least one subject.').max(10),
        levels: z.array(LEVEL).min(1, 'Choose at least one level.').max(5),
        experienceYears: z.number().int().min(0).max(60).nullable(),
        preferredAreas: z.array(z.string().max(60)).max(10),
        contactPhone: z
          .string()
          .trim()
          .regex(/^\+?[0-9 ]{7,20}$/, 'Use digits, spaces and an optional leading +.')
          .nullable(),
        about: z.string().trim().max(2000).nullable(),
      })
      .strict(),
  })
  .strict();

export const qualificationSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('add'),
      title: z.string().trim().min(2).max(200),
      institution: z.string().trim().min(2).max(200),
      year: z.number().int().min(1950).max(2100).nullable(),
    })
    .strict(),
  z.object({ action: z.literal('remove'), id: z.uuid() }).strict(),
]);

export const vacancyFieldsSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    subject: z.string().trim().min(2).max(80),
    level: LEVEL,
    contract: z.enum(['permanent', 'fixed_term', 'part_time', 'temporary']),
    requirements: z.string().trim().min(10).max(4000),
    description: z.string().trim().max(4000).nullable(),
    questions: z.array(z.string().trim().min(5).max(300)).max(5),
    deadline: z.iso.datetime({ offset: true }),
    salaryMinMinor: minor.nullable(),
    salaryMaxMinor: minor.nullable(),
    salaryCurrency: z.literal('RWF').nullable(),
    salaryPeriod: z.enum(['month', 'year']).nullable(),
    noApplicantFee: z.literal(true, 'Confirm applicants are never charged.'),
  })
  .strict()
  .superRefine((v, c) => {
    const parts = [v.salaryMinMinor, v.salaryCurrency, v.salaryPeriod].filter((x) => x !== null).length;
    if (parts !== 0 && parts !== 3)
      c.addIssue({
        code: 'custom',
        path: ['salaryMinMinor'],
        message: 'Give an amount, currency and period, or leave pay undisclosed.',
      });
    if (v.salaryMaxMinor && !v.salaryMinMinor)
      c.addIssue({ code: 'custom', path: ['salaryMaxMinor'], message: 'Add the lower amount too.' });
    if (v.salaryMaxMinor && v.salaryMinMinor && BigInt(v.salaryMaxMinor) < BigInt(v.salaryMinMinor))
      c.addIssue({
        code: 'custom',
        path: ['salaryMaxMinor'],
        message: 'The upper amount must not be below the lower.',
      });
  });

export const vacancySaveSchema = z
  .object({ campusId: z.uuid().nullable(), fields: vacancyFieldsSchema, submit: z.boolean() })
  .strict();

export const vacancyActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('save'), fields: vacancyFieldsSchema, submit: z.boolean() }).strict(),
  z
    .object({
      action: z.literal('close'),
      expectedVersion: z.number().int().min(1),
      outcome: z.enum(['closed', 'filled', 'cancelled']),
      reason: z.string().trim().min(10).max(2000),
    })
    .strict(),
]);

export const applySchema = z
  .object({
    cvDocumentId: z.uuid(),
    answers: z.array(z.string().trim().min(1, 'Answer every question.').max(2000)).max(5),
    consentVersion: z.literal(APPLICATION_CONSENT_VERSION, 'Review what the school will receive.'),
    idempotencyKey: z.uuid(),
  })
  .strict();

export const teacherApplicationActionSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('withdraw'),
      expectedVersion: z.number().int().min(1),
      reason: z.string().trim().max(1000).nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal('confirm_hire'),
      statement: z.enum(['confirmed_employment', 'disputed']),
      note: z.string().trim().max(1000).nullable(),
    })
    .strict(),
]);

export const schoolApplicationActionSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('transition'),
      expectedVersion: z.number().int().min(1),
      to: z.enum(['under_review', 'shortlisted', 'interview', 'offer', 'hired', 'rejected']),
      message: z.string().trim().max(1000).nullable(),
    })
    .strict(),
  z.object({ action: z.literal('note'), note: z.string().trim().min(1).max(2000) }).strict(),
]);

export const moderationSchema = z
  .object({
    versionId: z.uuid(),
    decision: z.enum(['approve', 'return', 'reject']),
    reason: z.string().trim().min(10).max(2000),
  })
  .strict();

/** Allowed next statuses for school reviewers; mirrors transition_application (the database is authoritative). */
export const NEXT_STATUSES: Record<string, string[]> = {
  received: ['under_review', 'rejected'],
  under_review: ['shortlisted', 'rejected'],
  shortlisted: ['interview', 'offer', 'rejected'],
  interview: ['offer', 'rejected'],
  offer: ['hired', 'rejected'],
};

type Tone = 'neutral' | 'teal' | 'ok' | 'warn' | 'stop';
export const APPLICATION_STATUS: Record<string, { label: string; tone: Tone }> = {
  received: { label: 'Received', tone: 'neutral' },
  under_review: { label: 'Under review', tone: 'teal' },
  shortlisted: { label: 'Shortlisted', tone: 'teal' },
  interview: { label: 'Interview', tone: 'teal' },
  offer: { label: 'Offer made', tone: 'ok' },
  hired: { label: 'Hired (school-reported)', tone: 'ok' },
  rejected: { label: 'Not progressing', tone: 'neutral' },
  withdrawn: { label: 'Withdrawn by you', tone: 'neutral' },
  vacancy_cancelled: { label: 'Vacancy cancelled', tone: 'warn' },
};
export const TRANSITION_VERB: Record<string, string> = {
  under_review: 'Start review',
  shortlisted: 'Shortlist',
  interview: 'Invite to interview',
  offer: 'Record an offer',
  hired: 'Record as hired',
  rejected: 'Not progressing',
};
export const VACANCY_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'ok' },
  closed: { label: 'Closed', tone: 'neutral' },
  filled: { label: 'Filled', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'stop' },
};
export const REVIEW_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Draft, not submitted', tone: 'neutral' },
  submitted: { label: 'Waiting for moderation', tone: 'warn' },
  returned: { label: 'Returned for changes', tone: 'stop' },
  approved: { label: 'Approved', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'stop' },
  superseded: { label: 'Replaced', tone: 'neutral' },
};
export const SCAN_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Safety check pending', tone: 'warn' },
  clean: { label: 'Passed safety check', tone: 'ok' },
  rejected: { label: 'Failed safety check', tone: 'stop' },
};
export const CONTRACT_LABEL: Record<string, string> = {
  permanent: 'Permanent',
  fixed_term: 'Fixed term',
  part_time: 'Part-time',
  temporary: 'Temporary',
};

export interface PublicVacancy {
  id: string;
  version: number;
  title: string;
  subject: string;
  level: string;
  contract: string;
  requirements: string;
  description: string | null;
  questions: string[];
  deadline: string;
  salary: { minMinor: string; maxMinor: string | null; currency: string; period: string } | null;
  status: string;
  open: boolean;
  institution: { id: string; name: string; slug: string; type: string };
  campus: { id: string; name: string; areaId: string | null; areaName: string | null } | null;
  synthetic: boolean;
}

export function salaryText(s: PublicVacancy['salary']): string {
  if (!s) return 'Not disclosed';
  const fmt = (v: string) => v.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const range =
    s.maxMinor && s.maxMinor !== s.minMinor ? `${fmt(s.minMinor)}–${fmt(s.maxMinor)}` : fmt(s.minMinor);
  return `${s.currency} ${range} per ${s.period}`;
}

export function deadlineText(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Kigali',
  });
}
