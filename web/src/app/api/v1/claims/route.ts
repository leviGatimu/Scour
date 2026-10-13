import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { claimSchema } from '@/domain/operator';
import { requireActor, requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, newRequestId, readJson } from '@/server/api/http';
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const b = await readJson(request, claimSchema);
    const { data, error } = await db.rpc('submit_school_claim', {
      p_institution: b.institutionId,
      p_campus: b.campusId,
      p_role: b.role,
      p_note: b.authorityNote,
    });
    checkDb(error);
    return NextResponse.json(
      { id: data, status: 'pending', requestId },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'claims');
  }
}
