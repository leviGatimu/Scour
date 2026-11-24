import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';
import { vacancyActionSchema } from '@/domain/recruitment';

/** Edits create a new version for moderation; closing keeps every existing application. */
export const POST = actionRoute<typeof vacancyActionSchema, { id: string; jobId: string }>({
  route: 'school_job',
  schema: vacancyActionSchema,
  run: async ({ db, body, params }) => {
    const institution = z.uuid().safeParse(params.id);
    const vacancy = z.uuid().safeParse(params.jobId);
    if (!institution.success || !vacancy.success)
      throw new HttpError(404, 'not_found', 'Vacancy unavailable.');
    if (body.action === 'save') {
      const { data, error } = await db.rpc('save_vacancy_draft', {
        p_vacancy: vacancy.data,
        p_institution: institution.data,
        p_campus: null as unknown as string,
        p: body.fields,
        p_submit: body.submit,
      });
      checkRpc(error);
      return data;
    }
    const { data, error } = await db.rpc('close_vacancy', {
      p_vacancy: vacancy.data,
      p_expected: body.expectedVersion,
      p_outcome: body.outcome,
      p_reason: body.reason,
    });
    checkRpc(error);
    return { version: data };
  },
});
