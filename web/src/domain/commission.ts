import { z } from 'zod';

const reason = z.string().trim().min(10, 'Give a reason of at least 10 characters.').max(2000);
const minor = z.string().regex(/^[0-9]{1,15}$/, 'Enter a whole amount without separators.');
const signedMinor = z.string().regex(/^-?[0-9]{1,15}$/, 'Enter a whole amount; use a minus sign to reduce.');

export const agreementTermsSchema = z
  .object({
    validFrom: z.iso.date(),
    validTo: z.iso.date().nullable(),
    attributionWindowDays: z.number().int().min(1).max(730).nullable(),
    acknowledgmentDays: z.number().int().min(1).max(60).nullable(),
    feeBasis: z.enum(['fixed', 'percentage']).nullable(),
    fixedFeeMinor: minor.nullable(),
    percentageBp: z.number().int().min(1).max(10000).nullable(),
    currency: z.literal('RWF').nullable(),
    capMinor: minor.nullable(),
    rounding: z.enum(['half_up', 'down']).nullable(),
    exclusions: z.string().trim().max(1000).nullable(),
    qualifyingRule: z.string().trim().min(10).max(2000).nullable(),
    cancellationRule: z.string().trim().min(10).max(2000).nullable(),
    signedReference: z.string().trim().min(3).max(200).nullable(),
  })
  .strict();

export const agreementActionSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('save_draft'),
      agreementId: z.uuid().nullable(),
      institutionId: z.uuid(),
      reference: z.string().regex(/^[A-Z0-9][A-Z0-9-]{2,59}$/, 'Use capitals, digits and hyphens (3–60).'),
      terms: agreementTermsSchema,
      scopes: z
        .array(z.object({ offeringId: z.uuid(), periodId: z.uuid() }).strict())
        .min(1)
        .max(50),
    })
    .strict(),
  z.object({ action: z.literal('activate'), versionId: z.uuid(), reason }).strict(),
  z.object({ action: z.literal('end'), versionId: z.uuid(), reason }).strict(),
]);

export const commissionActionSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('approve'),
      referralId: z.uuid(),
      eligibleTuitionMinor: minor.nullable(),
      reason,
      idempotencyKey: z.uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal('adjust'),
      entitlementId: z.uuid(),
      amountMinor: signedMinor,
      reason,
      idempotencyKey: z.uuid(),
    })
    .strict(),
  z.object({ action: z.literal('void'), entitlementId: z.uuid(), reason }).strict(),
  z
    .object({
      action: z.literal('issue_invoice'),
      institutionId: z.uuid(),
      entitlementIds: z.array(z.uuid()).min(1).max(100),
      dueOn: z.iso.date(),
      idempotencyKey: z.uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal('record_receipt'),
      institutionId: z.uuid(),
      reference: z.string().trim().min(3).max(120),
      amountMinor: minor,
      currency: z.literal('RWF'),
      receivedOn: z.iso.date(),
      evidence: z.string().trim().min(10).max(1000),
    })
    .strict(),
  z
    .object({ action: z.literal('verify_receipt'), receiptId: z.uuid(), accept: z.boolean(), reason })
    .strict(),
  z
    .object({
      action: z.literal('allocate'),
      receiptId: z.uuid(),
      invoiceId: z.uuid(),
      amountMinor: minor,
      idempotencyKey: z.uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal('credit'),
      invoiceId: z.uuid(),
      kind: z.enum(['credit_note', 'refund']),
      amountMinor: minor,
      reason,
      idempotencyKey: z.uuid(),
    })
    .strict(),
  z.object({ action: z.literal('resolve_dispute'), disputeId: z.uuid(), resolution: reason }).strict(),
]);

type Tone = 'neutral' | 'teal' | 'ok' | 'warn' | 'stop';
export const INVOICE_STATUS: Record<string, { label: string; tone: Tone }> = {
  issued: { label: 'Issued', tone: 'neutral' },
  due: { label: 'Due soon', tone: 'warn' },
  overdue: { label: 'Overdue', tone: 'stop' },
  partially_paid: { label: 'Partly paid', tone: 'warn' },
  paid: { label: 'Paid', tone: 'ok' },
  credited: { label: 'Credited', tone: 'neutral' },
  disputed: { label: 'Disputed', tone: 'stop' },
  void: { label: 'Void', tone: 'neutral' },
};
export const RECEIPT_STATUS: Record<string, { label: string; tone: Tone }> = {
  recorded: { label: 'Recorded, not verified', tone: 'warn' },
  verified: { label: 'Verified', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'stop' },
};

/** Formats integer minor units exactly (RWF has no minor unit). */
export function formatMinor(amount: string | null | undefined, currency = 'RWF'): string {
  if (amount === null || amount === undefined || !/^-?[0-9]+$/.test(amount)) return 'Not recorded';
  const negative = amount.startsWith('-');
  const digits = negative ? amount.slice(1) : amount;
  return `${negative ? '−' : ''}${currency} ${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

export interface InvoiceJson {
  id: string;
  number: string;
  institutionId: string;
  institutionName: string;
  currency: string;
  issuedOn: string;
  dueOn: string;
  synthetic: boolean;
  totalMinor: string;
  paidMinor: string;
  creditedMinor: string;
  balanceMinor: string;
  status: string;
  items: {
    entitlementId: string;
    amountMinor: string;
    referralId: string;
    learner: string | null;
    programme: string;
    intake: string;
    basis: string;
  }[];
  credits: { kind: string; amountMinor: string; reason: string; at: string }[];
  payments: { amountMinor: string; receiptReference: string; at: string }[];
  disputes: { id: string; status: string; reason: string; resolution: string | null; at: string }[];
}
