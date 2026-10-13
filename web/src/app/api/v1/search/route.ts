import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { handleError, kigaliToday, newRequestId, readJson } from '@/server/api/http';
import { search, searchRequestSchema } from '@/server/catalogue/search-service';
import { serverEnv } from '@/server/env';
import { log } from '@/server/log';

export const dynamic = 'force-dynamic';

/** POST /api/v1/search — canonical needs in a bounded body; deterministic evidence-grouped results. */
export async function POST(request: Request) {
  let requestId = newRequestId();
  const started = performance.now();
  try {
    await enforceBudget('public');
    const body = await readJson(request, searchRequestSchema);
    requestId = body.requestId;
    const result = await search(body.requestId, body.needs, kigaliToday(), serverEnv().SCOUR_ENVIRONMENT);
    log('info', 'search_completed', {
      requestId,
      status: result.status,
      durationMs: Math.round(performance.now() - started),
      ...(result.status === 'results' ? { counts: result.counts } : {}),
    });
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return handleError(err, requestId, 'search');
  }
}
