import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { decisionSchema } from '@/domain/operator';
import { requireActor, requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, newRequestId, readJson } from '@/server/api/http';
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const b = await readJson(request, decisionSchema);
    const { data, error } = await db.rpc('decide_school_proposal', {
      p_id: b.id,
      p_decision: b.decision,
      p_reason: b.reason,
    });
    checkDb(error);
    return NextResponse.json({ id: data, requestId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'review_proposal');
  }
}
