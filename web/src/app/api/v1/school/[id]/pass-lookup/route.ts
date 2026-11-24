import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';

/**
 * A school checks a visitor's pass. Only admissions staff of this school get an answer; a code alone never
 * reveals personal details, and an unknown code looks the same as one belonging to another school.
 */
export const POST = actionRoute<z.ZodObject<{ code: z.ZodString }>, { id: string }>({
  route: 'pass_lookup',
  schema: z.object({ code: z.string().trim().min(6).max(20) }).strict(),
  budget: 'pass_lookup',
  run: async ({ db, body, params }) => {
    const institution = z.uuid().safeParse(params.id);
    if (!institution.success) throw new HttpError(404, 'not_found', 'School workspace unavailable.');
    const { data, error } = await db.rpc('lookup_referral_pass', {
      p_institution: institution.data,
      p_code: body.code,
    });
    checkRpc(error);
    return { referralId: data ?? null };
  },
});
