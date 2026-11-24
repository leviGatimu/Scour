import { z } from 'zod';
import { actionRoute, checkRpc, privateRead } from '@/server/api/action';
import { HttpError } from '@/server/api/http';
import { referralActionSchema } from '@/domain/referrals';

const id = z.uuid();
function referralId(raw: string) {
  const parsed = id.safeParse(raw);
  if (!parsed.success) throw new HttpError(404, 'not_found', 'This introduction is unavailable.');
  return parsed.data;
}

/** Returns only the fields this viewer (family, school admissions or reviewer) may see. */
export const GET = privateRead<{ id: string }>('referral', async ({ db, params }) => {
  const { data, error } = await db.rpc('referral_detail', { p_referral: referralId(params.id) });
  checkRpc(error);
  return data;
});

/** One endpoint per record; each action's database function checks the caller's own authority. */
export const POST = actionRoute<typeof referralActionSchema, { id: string }>({
  route: 'referral_action',
  schema: referralActionSchema,
  budget: 'referral',
  run: async ({ db, body, params }) => {
    const r = referralId(params.id);
    const call = async (
      fn: () => PromiseLike<{ data: unknown; error: { code: string; message: string } | null }>,
    ) => {
      const { data, error } = await fn();
      checkRpc(error);
      return data;
    };
    switch (body.action) {
      case 'cancel':
        return {
          version: await call(() =>
            db.rpc('cancel_referral', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_reason: body.reason,
            }),
          ),
        };
      case 'correct':
        return {
          version: await call(() =>
            db.rpc('correct_referral', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_contact_phone: body.contactPhone,
              p_preferred: body.preferredContact,
              p_message: body.message || null,
              p_reason: body.reason,
            }),
          ),
        };
      case 'rotate_pass':
        return { passCode: await call(() => db.rpc('rotate_referral_pass', { p_referral: r })) };
      case 'family_statement':
        return {
          version: await call(() =>
            db.rpc('submit_family_statement', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_statement: body.statement,
              p_note: body.note,
            }),
          ),
        };
      case 'acknowledge':
        return {
          version: await call(() =>
            db.rpc('acknowledge_referral', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_decision: body.decision,
              p_reason: body.reason,
            }),
          ),
        };
      case 'progress':
        return {
          version: await call(() =>
            db.rpc('record_referral_progress', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_progress: body.progress,
              p_note: body.note,
            }),
          ),
        };
      case 'enrolment_report':
        if (body.outcome === 'enrolled' && !body.enrolledOn)
          throw new HttpError(422, 'invalid_request', 'Enter the date the learner enrolled.', [
            { field: 'enrolledOn', message: 'Enter the enrolment date.' },
          ]);
        return {
          version: await call(() =>
            db.rpc('report_enrolment', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_outcome: body.outcome,
              p_enrolled_on: body.outcome === 'enrolled' ? body.enrolledOn : null,
              p_evidence_summary: body.evidenceSummary,
              p_evidence_reference: body.evidenceReference,
            }),
          ),
        };
      case 'assisted_statement':
        return {
          version: await call(() =>
            db.rpc('record_assisted_statement', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_statement: body.statement,
              p_method_note: body.methodNote,
            }),
          ),
        };
      case 'review_attribution':
        return {
          version: await call(() =>
            db.rpc('review_attribution', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_decision: body.decision,
              p_reason: body.reason,
            }),
          ),
        };
      case 'review_enrolment':
        return {
          version: await call(() =>
            db.rpc('review_enrolment', {
              p_referral: r,
              p_expected: body.expectedVersion,
              p_decision: body.decision,
              p_reason: body.reason,
            }),
          ),
        };
      case 'erase':
        await call(() => db.rpc('erase_referral_personal_data', { p_referral: r, p_reason: body.reason }));
        return { erased: true };
    }
  },
});
