import { actionRoute, checkRpc } from '@/server/api/action';
import { moderationSchema } from '@/domain/recruitment';

/** Independent vacancy moderation (MFA, not the author, not school staff). */
export const POST = actionRoute({
  route: 'vacancy_moderation',
  schema: moderationSchema,
  run: async ({ db, body }) => {
    const { error } = await db.rpc('moderate_vacancy_version', {
      p_version: body.versionId,
      p_decision: body.decision,
      p_reason: body.reason,
    });
    checkRpc(error);
    return { decided: body.decision };
  },
});
