import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';
import { vacancySaveSchema } from '@/domain/recruitment';

/** Creates a vacancy draft (optionally submitting it for moderation). Hiring permission is checked in the database. */
export const POST = actionRoute<typeof vacancySaveSchema, { id: string }>({
  route: 'school_jobs',
  schema: vacancySaveSchema,
  status: 201,
  run: async ({ db, body, params }) => {
    const institution = z.uuid().safeParse(params.id);
    if (!institution.success) throw new HttpError(404, 'not_found', 'School workspace unavailable.');
    const { data, error } = await db.rpc('save_vacancy_draft', {
      p_vacancy: null as unknown as string,
      p_institution: institution.data,
      p_campus: body.campusId as string,
      p: body.fields,
      p_submit: body.submit,
    });
    checkRpc(error);
    return data;
  },
});
