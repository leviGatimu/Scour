import { actionRoute, checkRpc, privateRead } from '@/server/api/action';
import { createReferralSchema, REQUIRED_SHARED_FIELDS } from '@/domain/referrals';

/** The signed-in family's own introductions. */
export const GET = privateRead('referrals', async ({ db }) => {
  const { data, error } = await db.rpc('family_referrals');
  checkRpc(error);
  return { referrals: data };
});

/**
 * Registers a consented introduction. Origin, timestamps and the pass code are assigned by the database.
 * The pass code is returned once; afterwards it can only be replaced by the family.
 */
export const POST = actionRoute({
  route: 'referrals',
  schema: createReferralSchema,
  budget: 'referral',
  status: 201,
  run: async ({ db, body }) => {
    const shared: string[] = [...REQUIRED_SHARED_FIELDS];
    if (body.sharePhone) shared.push('contact_phone');
    if (body.shareMessage) shared.push('message');
    const { data, error } = await db.rpc('create_referral', {
      p_idempotency: body.idempotencyKey,
      p_learner: body.learnerId,
      p_offering: body.offeringId,
      p_period: body.periodId,
      p_contact_name: body.contactName,
      p_contact_phone: body.sharePhone ? body.contactPhone : null,
      p_preferred: body.preferredContact,
      p_message: body.shareMessage ? body.message : null,
      p_shared_fields: shared,
      p_adult: body.adultConfirmed,
      p_guardian: body.guardianConfirmed,
      p_consent_version: body.consentVersion,
    });
    checkRpc(error);
    return data;
  },
});
