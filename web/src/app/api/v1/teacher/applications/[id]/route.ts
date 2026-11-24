import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';
import { teacherApplicationActionSchema } from '@/domain/recruitment';

/** The teacher's own actions on their application: withdraw, or confirm/dispute a school-reported hire. */
export const POST = actionRoute<typeof teacherApplicationActionSchema, { id: string }>({
  route: 'teacher_application',
  schema: teacherApplicationActionSchema,
  run: async ({ db, body, params }) => {
    const app = z.uuid().safeParse(params.id);
    if (!app.success) throw new HttpError(404, 'not_found', 'Application unavailable.');
    if (body.action === 'withdraw') {
      const { data, error } = await db.rpc('withdraw_application', {
        p_app: app.data,
        p_expected: body.expectedVersion,
        p_reason: body.reason,
      });
      checkRpc(error);
      return { version: data };
    }
    const { error } = await db.rpc('confirm_hire', {
      p_app: app.data,
      p_statement: body.statement,
      p_note: body.note,
    });
    checkRpc(error);
    return { recorded: true };
  },
});
