import { z } from 'zod';

export const REFERRAL_CONSENT_VERSION = 'referral-sharing-2026-10-13';
export const REQUIRED_SHARED_FIELDS = [
  'contact_name',
  'contact_email',
  'learner_given_name',
  'learner_level',
  'offering',
  'intake',
] as const;

export const SHARED_FIELD_LABEL: Record<string, string> = {
  contact_name: 'Your name',
  contact_email: 'Your verified email address',
  contact_phone: 'Your phone number',
  learner_given_name: "The learner's first name",
  learner_level: 'The education level they are seeking',
  offering: 'The programme you chose',
  intake: 'The intake you chose',
  message: 'Your message to the school',
};

const reason = z.string().trim().min(10, 'Give a reason of at least 10 characters.').max(2000);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ]{7,20}$/, 'Use digits, spaces and an optional leading +.');

export const learnerSchema = z
  .object({
    id: z.uuid().nullable(),
    givenName: z.string().trim().min(1, 'Enter a first name.').max(60),
    level: z.enum(['nursery', 'primary', 'secondary', 'tvet', 'university']),
  })
  .strict();

export const createReferralSchema = z
  .object({
    idempotencyKey: z.uuid(),
    learnerId: z.uuid(),
    offeringId: z.uuid(),
    periodId: z.uuid(),
    contactName: z.string().trim().min(2, 'Enter your name.').max(120),
    contactPhone: phone.nullable(),
    preferredContact: z.enum(['email', 'phone']),
    message: z.string().trim().max(1000).nullable(),
    sharePhone: z.boolean(),
    shareMessage: z.boolean(),
    adultConfirmed: z.literal(true, 'Confirm you are an adult with permission to make this enquiry.'),
    guardianConfirmed: z.literal(true, 'Confirm you are the parent or guardian, or have their permission.'),
    consentVersion: z.literal(REFERRAL_CONSENT_VERSION, 'Review the current sharing notice.'),
  })
  .strict()
  .superRefine((v, c) => {
    if (v.sharePhone !== (v.contactPhone !== null))
      c.addIssue({
        code: 'custom',
        path: ['contactPhone'],
        message: 'Add a phone number only if you choose to share it.',
      });
    if (v.shareMessage !== (v.message !== null && v.message !== ''))
      c.addIssue({
        code: 'custom',
        path: ['message'],
        message: 'Write a message only if you choose to share it.',
      });
    if (v.preferredContact === 'phone' && !v.contactPhone)
      c.addIssue({
        code: 'custom',
        path: ['preferredContact'],
        message: 'Share a phone number to be contacted by phone.',
      });
  });

const expected = z.number().int().min(1);
export const referralActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('cancel'), expectedVersion: expected, reason }).strict(),
  z
    .object({
      action: z.literal('correct'),
      expectedVersion: expected,
      contactPhone: phone.nullable(),
      preferredContact: z.enum(['email', 'phone']),
      message: z.string().trim().max(1000).nullable(),
      reason,
    })
    .strict(),
  z.object({ action: z.literal('rotate_pass') }).strict(),
  z
    .object({
      action: z.literal('family_statement'),
      expectedVersion: expected,
      statement: z.enum(['confirmed', 'did_not_enrol', 'incorrect_details', 'need_help']),
      note: z.string().trim().max(1000).nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal('acknowledge'),
      expectedVersion: expected,
      decision: z.enum(['accept', 'dispute_preexisting']),
      reason: reason.nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal('progress'),
      expectedVersion: expected,
      progress: z.enum(['visit_arranged', 'visited', 'applied', 'offered', 'declined']),
      note: z.string().trim().max(1000).nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal('enrolment_report'),
      expectedVersion: expected,
      outcome: z.enum(['enrolled', 'not_enrolled']),
      enrolledOn: z.iso.date().nullable(),
      evidenceSummary: z
        .string()
        .trim()
        .min(10, 'Describe the evidence in at least 10 characters.')
        .max(1000),
      evidenceReference: z.string().trim().min(2).max(200).nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal('assisted_statement'),
      expectedVersion: expected,
      statement: z.enum(['confirmed', 'did_not_enrol', 'incorrect_details', 'need_help']),
      methodNote: reason,
    })
    .strict(),
  z
    .object({
      action: z.literal('review_attribution'),
      expectedVersion: expected,
      decision: z.enum(['accepted', 'not_attributed']),
      reason,
    })
    .strict(),
  z
    .object({
      action: z.literal('review_enrolment'),
      expectedVersion: expected,
      decision: z.enum(['confirmed_eligible', 'not_eligible', 'disputed']),
      reason,
    })
    .strict(),
  z.object({ action: z.literal('erase'), reason }).strict(),
]);
export type ReferralAction = z.infer<typeof referralActionSchema>;

type Tone = 'neutral' | 'teal' | 'ok' | 'warn' | 'stop';
export const ATTRIBUTION: Record<string, { label: string; tone: Tone }> = {
  awaiting_acknowledgment: { label: 'Waiting for the school', tone: 'warn' },
  accepted: { label: 'School acknowledged', tone: 'ok' },
  disputed_preexisting: { label: 'School says already known', tone: 'stop' },
  acknowledgment_overdue: { label: 'School reply overdue', tone: 'warn' },
  not_attributed: { label: 'Not counted as a Scour introduction', tone: 'neutral' },
  attribution_expired: { label: 'Introduction period ended', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};
export const DELIVERY: Record<string, { label: string; tone: Tone }> = {
  delivered_to_dashboard: { label: 'In the school’s Scour inbox', tone: 'ok' },
  pending_no_recipient: { label: 'Waiting for school staff to receive it', tone: 'warn' },
};
export const PROGRESS: Record<string, { label: string; tone: Tone }> = {
  introduced: { label: 'Introduced', tone: 'neutral' },
  visit_arranged: { label: 'Visit arranged', tone: 'teal' },
  visited: { label: 'Visited', tone: 'teal' },
  applied: { label: 'Applied', tone: 'teal' },
  offered: { label: 'Place offered', tone: 'teal' },
  declined: { label: 'Declined', tone: 'neutral' },
};
export const ENROLMENT: Record<string, { label: string; tone: Tone }> = {
  not_reported: { label: 'No enrolment reported', tone: 'neutral' },
  school_reported_enrolled: { label: 'School reports enrolled', tone: 'warn' },
  school_reported_not_enrolled: { label: 'School reports not enrolled', tone: 'neutral' },
  awaiting_review: { label: 'Waiting for Scour review', tone: 'warn' },
  confirmed_eligible: { label: 'Enrolment confirmed', tone: 'ok' },
  not_eligible: { label: 'Reviewed: not counted', tone: 'neutral' },
  disputed: { label: 'Disagreement under review', tone: 'stop' },
};
export const STATEMENT_LABEL: Record<string, string> = {
  confirmed: 'Confirmed the learner enrolled',
  did_not_enrol: 'Said the learner did not enrol',
  incorrect_details: 'Said the details are wrong',
  need_help: 'Asked for help',
};
export const EVENT_LABEL: Record<string, string> = {
  registered: 'Introduction registered',
  delivered_to_dashboard: 'Delivered to the school’s Scour inbox',
  delivery_pending_no_recipient: 'Waiting for school staff to receive it',
  pass_code_rotated: 'Visit pass replaced',
  pass_scanned: 'Visit pass checked by the school',
  cancelled: 'Cancelled by the family',
  details_corrected: 'Contact details corrected',
  acknowledged: 'School acknowledged the introduction',
  disputed_preexisting: 'School said the learner was already known',
  acknowledgment_overdue: 'School did not reply in time',
  attribution_expired: 'Introduction period ended',
  enrolment_reported: 'School reported an outcome',
  family_statement: 'Family statement recorded',
  attribution_accepted: 'Scour accepted the introduction',
  attribution_not_attributed: 'Scour did not count the introduction',
  enrolment_confirmed_eligible: 'Scour confirmed the enrolment',
  enrolment_not_eligible: 'Scour did not count the enrolment',
  enrolment_disputed: 'Scour marked the outcome disputed',
  commission_approved: 'Commission approved (school billing)',
  personal_data_erased: 'Personal details erased',
};

export interface ReferralSummary {
  id: string;
  version: number;
  createdAt: string;
  institution: { id: string; name: string; slug: string };
  campus: string;
  offering: { id: string; programme: string; level: string };
  intake: { id: string; label: string; startsOn: string };
  learner: { id: string; givenName: string | null; level: string };
  commissionable: boolean;
  attributionStatus: string;
  deliveryStatus: string;
  progress: string;
  enrolmentStatus: string;
  acknowledgmentDueAt: string | null;
  attributionExpiresOn: string | null;
  erased: boolean;
}
export interface ReferralDetail extends ReferralSummary {
  viewer: 'family' | 'school' | 'staff';
  contact: {
    name: string;
    email: string;
    phone: string | null;
    preferred: string;
    message: string | null;
  } | null;
  sharedFields: string[];
  consentedAt: string;
  consentTextVersion: string;
  agreement: {
    id: string;
    version: number;
    reference: string;
    feeBasis: string;
    attributionWindowDays: number;
  } | null;
  events: {
    event: string;
    actorKind: string;
    at: string;
    reason?: string | null;
    statement?: string | null;
    outcome?: string | null;
    afterDeadline?: boolean | null;
  }[];
  enrolmentReports: {
    outcome: string;
    enrolledOn: string | null;
    evidenceSummary?: string | null;
    evidenceReference?: string | null;
    at: string;
  }[];
  familyStatements: { statement: string; method: string; at: string; note?: string | null }[];
  reviews: { kind: string; decision: string; reason: string; at: string }[];
}

/** The single next step each participant should take, in plain words. */
export function nextStep(r: ReferralSummary, viewer: 'family' | 'school' | 'staff'): string | null {
  if (r.attributionStatus === 'cancelled') return null;
  if (viewer === 'family') {
    if (r.deliveryStatus === 'pending_no_recipient')
      return 'The school has no staff receiving Scour introductions yet. You can also use its own contact details.';
    if (['school_reported_enrolled', 'school_reported_not_enrolled'].includes(r.enrolmentStatus))
      return 'The school reported an outcome. Tell us whether it is right.';
    if (r.attributionStatus === 'awaiting_acknowledgment')
      return 'Waiting for the school to reply. Nothing is needed from you.';
    if (r.enrolmentStatus === 'not_reported')
      return 'Contact or visit the school. Show your pass if you visit.';
    return null;
  }
  if (viewer === 'school') {
    if (['awaiting_acknowledgment', 'acknowledgment_overdue'].includes(r.attributionStatus))
      return 'Acknowledge this introduction, or say the learner was already known to you.';
    if (
      r.enrolmentStatus === 'not_reported' &&
      ['accepted', 'disputed_preexisting'].includes(r.attributionStatus)
    )
      return 'Record progress, then report the enrolment outcome when known.';
    return null;
  }
  if (['disputed_preexisting', 'acknowledgment_overdue'].includes(r.attributionStatus))
    return 'Review attribution.';
  if (
    ['awaiting_review', 'disputed', 'school_reported_enrolled', 'school_reported_not_enrolled'].includes(
      r.enrolmentStatus,
    )
  )
    return 'Review the enrolment evidence.';
  return null;
}
