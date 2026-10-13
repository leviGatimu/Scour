import 'server-only';
import { serverEnv } from '../env';
import { isAllowedRequestOrigin } from '@/domain/request-origin';
import { HttpError } from '../api/http';
import { sessionDb } from './client';
/** Identity is revalidated against Auth. Permissions always come from database memberships. */
export async function requireActor() {
  const db = await sessionDb();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user)
    throw new HttpError(401, 'sign_in_required', 'Sign in to use your school workspace.');
  return { db, user: data.user };
}
export function requireSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (
    !isAllowedRequestOrigin(
      origin,
      serverEnv().SCOUR_APP_ORIGIN ?? 'http://127.0.0.1:3102',
      request.headers.get('sec-fetch-site'),
    )
  )
    throw new HttpError(403, 'origin_denied', 'This action must be submitted from Scour.');
}
export function checkDb(error: { code: string; message: string } | null) {
  if (!error) return;
  const code = error.code;
  if (code === '42501')
    throw new HttpError(
      403,
      'scope_denied',
      'Your account does not have authority for this action. Review decisions require an independent assigned reviewer and two-factor authentication.',
    );
  if (code === '40001' || code === '23505')
    throw new HttpError(
      409,
      'version_conflict',
      'This record has changed or was already submitted. Refresh, compare the current facts and try again.',
    );
  if (['23514', '23503', '22P02', '22003', '23502'].includes(code))
    throw new HttpError(
      422,
      'invalid_change',
      'Check the institution, offering, evidence, amounts and required reasons before resubmitting.',
    );
  throw new HttpError(
    503,
    'workspace_unavailable',
    'The school workspace is temporarily unavailable. Your input is kept; please retry.',
    [],
    true,
  );
}
