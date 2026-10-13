import { z } from 'zod';
export const feeChangeSchema = z
  .object({
    feeItemId: z.uuid(),
    amountMinor: z
      .string()
      .regex(/^\d{1,18}$/)
      .nullable(),
    status: z.enum(['supported', 'unknown', 'disputed', 'conflicting', 'not_applicable']),
  })
  .strict()
  .superRefine((v, c) => {
    if (
      (v.status === 'supported' && v.amountMinor === null) ||
      (['unknown', 'not_applicable'].includes(v.status) && v.amountMinor !== null)
    )
      c.addIssue({
        code: 'custom',
        path: ['amountMinor'],
        message: 'Amount must agree with evidence status.',
      });
  });
export const changesSchema = z
  .object({
    programmeName: z.string().trim().min(2).max(200).optional(),
    mode: z.enum(['day', 'boarding', 'day_and_boarding']).optional(),
    teachingLanguages: z
      .array(z.enum(['en', 'rw', 'fr', 'sw']))
      .min(1)
      .max(4)
      .refine((v) => new Set(v).size === v.length, 'Languages must be unique.')
      .optional(),
    fees: z.array(feeChangeSchema).min(1).max(20).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Choose at least one change.')
  .refine(
    (v) => !v.fees || new Set(v.fees.map((f) => f.feeItemId)).size === v.fees.length,
    'Fee changes must be unique.',
  );
export type ProposalChanges = z.infer<typeof changesSchema>;
export const claimSchema = z
  .object({
    institutionId: z.uuid(),
    campusId: z.uuid().nullable(),
    role: z.string().trim().min(5).max(500),
    authorityNote: z.string().trim().min(10).max(2000),
  })
  .strict();
export const proposalSchema = z
  .object({
    id: z.uuid().nullable(),
    institutionId: z.uuid(),
    offeringId: z.uuid(),
    baseVersion: z.number().int().min(1),
    changes: changesSchema,
    evidenceId: z.uuid(),
    reason: z.string().trim().min(10).max(2000),
    submit: z.boolean(),
  })
  .strict();
export const decisionSchema = z
  .object({
    id: z.uuid(),
    decision: z.enum(['approve', 'return', 'reject']),
    reason: z.string().trim().min(10).max(2000),
  })
  .strict();
export const claimDecisionSchema = z
  .object({
    id: z.uuid(),
    approve: z.boolean(),
    reason: z.string().trim().min(10).max(2000),
    independentCheck: z.string().trim().min(10).max(2000),
  })
  .strict();
export const membershipSchema = z
  .object({ userId: z.uuid(), institutionId: z.uuid(), reason: z.string().trim().min(10).max(2000) })
  .strict();
export const claimRowSchema = z.object({
  id: z.uuid(),
  applicant_id: z.uuid(),
  institution_id: z.uuid(),
  campus_id: z.uuid().nullable(),
  role_description: z.string(),
  authority_note: z.string(),
  status: z.enum(['pending', 'approved', 'rejected']),
  decision_reason: z.string().nullable(),
  created_at: z.string(),
});
export const proposalRowSchema = z.object({
  id: z.uuid(),
  author_id: z.uuid(),
  institution_id: z.uuid(),
  offering_id: z.uuid(),
  base_version: z.number(),
  changes: changesSchema,
  evidence_id: z.uuid(),
  reason: z.string(),
  status: z.enum(['draft', 'submitted', 'returned', 'approved', 'rejected']),
  decision_reason: z.string().nullable(),
  publication_id: z.uuid().nullable(),
  updated_at: z.string(),
});
export const membershipRowSchema = z.object({
  user_id: z.uuid(),
  institution_id: z.uuid(),
  campus_id: z.uuid().nullable(),
  revoked_at: z.string().nullable(),
});
export type Claim = z.infer<typeof claimRowSchema>;
export type Proposal = z.infer<typeof proposalRowSchema>;
export type Membership = z.infer<typeof membershipRowSchema>;

export const reviewedEvidenceSchema = z.object({
  institution_id: z.uuid(),
  id: z.uuid(),
  summary: z.string(),
  title: z.string(),
  rights: z.enum(['permitted', 'synthetic']),
  reviewed_on: z.iso.date(),
  review_due_on: z.iso.date().nullable(),
});
export type ReviewedEvidence = z.infer<typeof reviewedEvidenceSchema>;
