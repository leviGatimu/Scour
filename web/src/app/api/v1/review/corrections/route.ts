import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireActor, requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, newRequestId, readJson } from '@/server/api/http';
const schema = z
  .object({
    id: z.uuid(),
    status: z.enum(['reviewing', 'closed']),
    reason: z.string().trim().min(10).max(2000),
  })
  .strict();
export async function GET() {
  const requestId = newRequestId();
  try {
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const { data, error } = await db
      .from('correction_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    checkDb(error);
    return NextResponse.json({ reports: data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'correction_queue');
  }
}
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const b = await readJson(request, schema);
    const { data, error } = await db.rpc('decide_correction', {
      p_id: b.id,
      p_status: b.status,
      p_reason: b.reason,
    });
    checkDb(error);
    return NextResponse.json({ id: data, requestId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'correction_decision');
  }
}
