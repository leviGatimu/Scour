import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';
import { schoolApplicationActionSchema } from '@/domain/recruitment';

/** School hiring actions on one application: status transitions (with version check) and private notes. */
export const POST = actionRoute<typeof schoolApplicationActionSchema, { id: string }>({
  route: 'school_application',
  schema: schoolApplicationActionSchema,
  run: async ({ db, body, params }) => {
    const app = z.uuid().safeParse(params.id);
    if (!app.success) throw new HttpError(404, 'not_found', 'Application unavailable.');
    if (body.action === 'transition') {
      const { data, error } = await db.rpc('transition_application', {
        p_app: app.data,
        p_expected: body.expectedVersion,
        p_to: body.to,
        p_message: body.message,
      });
      checkRpc(error);
      return { version: data };
    }
    const { data, error } = await db.rpc('add_application_note', { p_app: app.data, p_note: body.note });
    checkRpc(error);
    return { id: data };
  },
});
