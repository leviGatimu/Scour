import { actionRoute, checkRpc } from '@/server/api/action';
import { commissionActionSchema } from '@/domain/commission';

/** Exact integer amounts travel as strings; PostgreSQL parses them as bigint without float rounding. */
const big = (v: string | null) => v as unknown as number;

/**
 * Commission ledger actions. Every function checks its own staff role, MFA and independence from the school,
 * and replays with the same idempotency key return the original record instead of creating a second one.
 */
export const POST = actionRoute({
  route: 'commission',
  schema: commissionActionSchema,
  run: async ({ db, body }) => {
    const result = await (() => {
      switch (body.action) {
        case 'approve':
          return db.rpc('approve_commission', {
            p_referral: body.referralId,
            p_eligible_tuition_minor: big(body.eligibleTuitionMinor),
            p_reason: body.reason,
            p_idempotency: body.idempotencyKey,
          });
        case 'adjust':
          return db.rpc('adjust_commission', {
            p_entitlement: body.entitlementId,
            p_amount_minor: big(body.amountMinor),
            p_reason: body.reason,
            p_idempotency: body.idempotencyKey,
          });
        case 'void':
          return db.rpc('void_commission', { p_entitlement: body.entitlementId, p_reason: body.reason });
        case 'issue_invoice':
          return db.rpc('issue_commission_invoice', {
            p_institution: body.institutionId,
            p_entitlements: body.entitlementIds,
            p_due_on: body.dueOn,
            p_idempotency: body.idempotencyKey,
          });
        case 'record_receipt':
          return db.rpc('record_payment_receipt', {
            p_institution: body.institutionId,
            p_reference: body.reference,
            p_amount_minor: big(body.amountMinor),
            p_currency: body.currency,
            p_received_on: body.receivedOn,
            p_evidence: body.evidence,
          });
        case 'verify_receipt':
          return db.rpc('verify_payment_receipt', {
            p_receipt: body.receiptId,
            p_accept: body.accept,
            p_reason: body.reason,
          });
        case 'allocate':
          return db.rpc('allocate_receipt', {
            p_receipt: body.receiptId,
            p_invoice: body.invoiceId,
            p_amount_minor: big(body.amountMinor),
            p_idempotency: body.idempotencyKey,
          });
        case 'credit':
          return db.rpc('credit_invoice', {
            p_invoice: body.invoiceId,
            p_kind: body.kind,
            p_amount_minor: big(body.amountMinor),
            p_reason: body.reason,
            p_idempotency: body.idempotencyKey,
          });
        case 'resolve_dispute':
          return db.rpc('resolve_invoice_dispute', {
            p_dispute: body.disputeId,
            p_resolution: body.resolution,
          });
      }
    })();
    checkRpc(result.error);
    return { id: result.data ?? null };
  },
});
