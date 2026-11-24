import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';

/** Records overdue acknowledgments and ended introduction periods explicitly. Referral reviewers only. */
export const POST = actionRoute({
  route: 'referral_sweep',
  schema: z.object({}).strict(),
  run: async ({ db }) => {
    const { data, error } = await db.rpc('sweep_referral_deadlines');
    checkRpc(error);
    return data;
  },
});
