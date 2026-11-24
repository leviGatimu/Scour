import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';
import { applySchema } from '@/domain/recruitment';

/**
 * Submits an application. The database checks the open deadline, sharing consent, CV ownership and scan
 * state, and one-application-per-vacancy in a single transaction; a retry with the same key replays.
 */
export const POST = actionRoute<typeof applySchema, { id: string }>({
  route: 'apply',
  schema: applySchema,
  budget: 'application',
  status: 201,
  run: async ({ db, body, params }) => {
    const vacancy = z.uuid().safeParse(params.id);
    if (!vacancy.success) throw new HttpError(404, 'not_found', 'This vacancy is not available.');
    const { data, error } = await db.rpc('submit_application', {
      p_vacancy: vacancy.data,
      p_cv: body.cvDocumentId,
      p_answers: body.answers,
      p_consent_version: body.consentVersion,
      p_idempotency: body.idempotencyKey,
    });
    checkRpc(error);
    return data;
  },
});
