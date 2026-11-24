import 'server-only';
import { NextResponse } from 'next/server';
import type { z } from 'zod';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '../db/database.types';
import { requireActor, requireSameOrigin } from '../auth/actor';
import { enforceBudget, type BudgetAction } from './budget';
import { handleError, HttpError, newRequestId, readJson } from './http';

interface Context<B> {
  db: SupabaseClient<Database>;
  user: User;
  body: B;
  requestId: string;
}

/**
 * Database errors raised by Scour's scoped functions carry curated, user-facing messages. Constraint and
 * internal failures do not, so they are replaced by a generic message. Unauthorised and missing records
 * share one response so record existence never leaks.
 */
export function checkRpc(error: { code: string; message: string } | null) {
  if (!error) return;
  const internal =
    /violates|relation|column|constraint|syntax|function|permission denied|operator does not exist/i.test(
      error.message,
    );
  const message = internal ? null : error.message.slice(0, 300);
  switch (error.code) {
    case '42501':
      throw new HttpError(
        403,
        'not_permitted',
        message ?? 'This record is unavailable, or your account does not have permission for this action.',
      );
    case '40001':
      throw new HttpError(
        409,
        'stale_or_closed',
        message ??
          'This record changed since you opened it. Refresh to see the current version, then try again.',
      );
    case '23505':
      throw new HttpError(
        409,
        'duplicate',
        message ?? 'This was already recorded. Refresh to see the existing record.',
      );
    case '23514':
    case '23503':
    case '23502':
    case '22P02':
    case '22003':
    case '22007':
    case '22008':
      throw new HttpError(
        422,
        'invalid_request',
        message ?? 'Some details are not valid. Check them and try again.',
      );
    case 'PGRST202':
    case 'PGRST203':
      throw new HttpError(
        503,
        'service_unavailable',
        'This service is temporarily unavailable. Please retry.',
        [],
        true,
      );
  }
  throw new HttpError(
    503,
    'service_unavailable',
    'This service is temporarily unavailable. Your input is kept; please retry.',
    [],
    true,
  );
}

/** POST handler for a signed-in action: same-origin, verified user, budget, validated body, safe errors. */
export function actionRoute<S extends z.ZodType, P = Record<string, string>>(opts: {
  route: string;
  schema: S;
  budget?: BudgetAction;
  status?: number;
  run: (ctx: Context<z.infer<S>> & { params: P }) => Promise<unknown>;
}) {
  return async (request: Request, segment?: { params: Promise<P> }) => {
    const requestId = newRequestId();
    try {
      requireSameOrigin(request);
      const { db, user } = await requireActor();
      await enforceBudget(opts.budget ?? 'operator', user.id);
      const body = await readJson(request, opts.schema);
      const params = (segment ? await segment.params : {}) as P;
      const result = await opts.run({ db, user, body, params, requestId });
      return NextResponse.json(
        { result: result ?? null, requestId },
        { status: opts.status ?? 200, headers: { 'Cache-Control': 'no-store' } },
      );
    } catch (e) {
      return handleError(e, requestId, opts.route);
    }
  };
}

/** GET handler for a signed-in, private read. Never cached. */
export function privateRead<P = Record<string, string>>(
  route: string,
  run: (ctx: { db: SupabaseClient<Database>; user: User; params: P; url: URL }) => Promise<unknown>,
) {
  return async (request: Request, segment?: { params: Promise<P> }) => {
    const requestId = newRequestId();
    try {
      const { db, user } = await requireActor();
      await enforceBudget('operator', user.id);
      const params = (segment ? await segment.params : {}) as P;
      const data = await run({ db, user, params, url: new URL(request.url) });
      return NextResponse.json(data ?? null, { headers: { 'Cache-Control': 'private, no-store' } });
    } catch (e) {
      return handleError(e, requestId, route);
    }
  };
}
