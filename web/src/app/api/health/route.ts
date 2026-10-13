import { NextResponse } from 'next/server';
import { publicDb } from '@/server/db/public-client';
import { serverEnv } from '@/server/env';

export const dynamic = 'force-dynamic';

/** GET /api/health — liveness plus an uncached catalogue read. Reports state, never configuration values. */
export async function GET() {
  const started = performance.now();
  try {
    const env = serverEnv();
    const { error } = await publicDb().from('currencies').select('code').limit(1);
    if (error) throw error;
    return NextResponse.json(
      {
        status: 'ok',
        environment: env.SCOUR_ENVIRONMENT,
        catalogue: 'reachable',
        ms: Math.round(performance.now() - started),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { status: 'degraded', catalogue: 'unreachable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
