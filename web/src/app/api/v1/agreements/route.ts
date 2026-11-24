import { actionRoute, checkRpc } from '@/server/api/action';
import { agreementActionSchema } from '@/domain/commission';

/** Partner terms: drafting, independent activation and ending. Commission staff with MFA only. */
export const POST = actionRoute({
  route: 'agreements',
  schema: agreementActionSchema,
  run: async ({ db, body }) => {
    if (body.action === 'save_draft') {
      const t = body.terms;
      const { data, error } = await db.rpc('save_agreement_draft', {
        p_agreement: body.agreementId,
        p_institution: body.institutionId,
        p_reference: body.reference,
        p_terms: {
          validFrom: t.validFrom,
          validTo: t.validTo,
          attributionWindowDays: t.attributionWindowDays,
          acknowledgmentDays: t.acknowledgmentDays,
          feeBasis: t.feeBasis,
          fixedFeeMinor: t.feeBasis === 'fixed' ? t.fixedFeeMinor : null,
          percentageBp: t.feeBasis === 'percentage' ? t.percentageBp : null,
          currency: t.currency,
          capMinor: t.capMinor,
          rounding: t.rounding,
          exclusions: t.exclusions || null,
          qualifyingRule: t.qualifyingRule,
          cancellationRule: t.cancellationRule,
          signedReference: t.signedReference,
        },
        p_scopes: body.scopes,
      });
      checkRpc(error);
      return { versionId: data };
    }
    const fn = body.action === 'activate' ? 'activate_agreement_version' : 'end_agreement_version';
    const { data, error } = await db.rpc(fn, { p_version: body.versionId, p_reason: body.reason });
    checkRpc(error);
    return { versionId: data };
  },
});
