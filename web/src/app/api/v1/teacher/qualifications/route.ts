import { actionRoute, checkRpc } from '@/server/api/action';
import { qualificationSchema } from '@/domain/recruitment';

/** Self-reported qualifications. No verified label can be set here or anywhere in the current scope. */
export const POST = actionRoute({
  route: 'teacher_qualifications',
  schema: qualificationSchema,
  run: async ({ db, body }) => {
    if (body.action === 'add') {
      const { data, error } = await db.rpc('add_teacher_qualification', {
        p_title: body.title,
        p_institution: body.institution,
        p_year: body.year,
      });
      checkRpc(error);
      return { id: data };
    }
    const { error } = await db.rpc('remove_teacher_qualification', { p_id: body.id });
    checkRpc(error);
    return { removed: true };
  },
});
