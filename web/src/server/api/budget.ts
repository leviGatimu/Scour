import 'server-only';
import { publicDb } from '../db/public-client';
import { HttpError } from './http';
/** No client-supplied IP headers are trusted. Guests share a provisional local budget until hosting supplies a trusted ingress identity. */
export type BudgetAction =
  'public' | 'auth' | 'operator' | 'correction' | 'referral' | 'application' | 'upload' | 'pass_lookup';

export async function enforceBudget(action: BudgetAction, verifiedUserId?: string) {
  const { data, error } = await publicDb().rpc('consume_request_budget', {
    p_bucket: verifiedUserId ?? 'shared-guest',
    p_action: action,
  });
  if (error)
    throw new HttpError(
      503,
      'budget_service_unavailable',
      'Request controls are temporarily unavailable. Please retry shortly.',
      [],
      true,
    );
  if (!data)
    throw new HttpError(
      429,
      'request_limit',
      'Too many requests in this minute. Your input is kept; try again in a minute.',
      [],
      true,
    );
}
