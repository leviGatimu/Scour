import { actionRoute, checkRpc } from '@/server/api/action';
import { learnerSchema } from '@/domain/referrals';

/** Adds or renames one of the family's learners. Only the first name and level are kept. */
export const POST = actionRoute({
  route: 'learners',
  schema: learnerSchema,
  budget: 'referral',
  status: 201,
  run: async ({ db, body }) => {
    const { data, error } = await db.rpc('save_family_learner', {
      p_id: body.id,
      p_given_name: body.givenName,
      p_level: body.level,
    });
    checkRpc(error);
    return { id: data };
  },
});
