import { actionRoute, checkRpc } from '@/server/api/action';
import { profileSchema } from '@/domain/recruitment';

/** Creates or updates the signed-in teacher's private profile with an optimistic version check. */
export const PUT = actionRoute({
  route: 'teacher_profile',
  schema: profileSchema,
  run: async ({ db, body }) => {
    const { data, error } = await db.rpc('save_teacher_profile', {
      p: body.profile,
      p_expected: body.expectedVersion,
    });
    checkRpc(error);
    return { version: data };
  },
});
