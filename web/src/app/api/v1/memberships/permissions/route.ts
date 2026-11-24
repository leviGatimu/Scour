import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { PERMISSIONS } from '@/domain/account';

/** An independent catalogue reviewer (MFA) sets what an approved school member may do. Never self-service. */
export const POST = actionRoute({
  route: 'membership_permissions',
  schema: z
    .object({
      userId: z.uuid(),
      institutionId: z.uuid(),
      permissions: z.array(z.enum(PERMISSIONS)).min(1).max(4),
      reason: z.string().trim().min(10).max(2000),
    })
    .strict(),
  run: async ({ db, body }) => {
    const { data, error } = await db.rpc('set_membership_permissions', {
      p_user: body.userId,
      p_institution: body.institutionId,
      p_permissions: body.permissions,
      p_reason: body.reason,
    });
    checkRpc(error);
    return { permissions: data };
  },
});
