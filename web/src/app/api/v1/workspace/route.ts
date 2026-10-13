import { NextResponse } from 'next/server';
import { requireActor } from '@/server/auth/actor';
import { loadWorkspace } from '@/server/auth/workspace';
import { handleError, newRequestId } from '@/server/api/http';
export async function GET() {
  const requestId = newRequestId();
  try {
    const { db, user } = await requireActor();
    return NextResponse.json(await loadWorkspace(db, user.id), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'workspace');
  }
}
