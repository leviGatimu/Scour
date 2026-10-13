import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { proposalSchema } from '@/domain/operator';
import { requireActor, requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, newRequestId, readJson } from '@/server/api/http';
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const b = await readJson(request, proposalSchema);
    const { data, error } = await db.rpc('save_school_proposal', {
      p_id: b.id,
      p_institution: b.institutionId,
      p_offering: b.offeringId,
      p_base_version: b.baseVersion,
      p_changes: b.changes,
      p_evidence: b.evidenceId,
      p_reason: b.reason,
      p_submit: b.submit,
    });
    checkDb(error);
    return NextResponse.json(
      { id: data, status: b.submit ? 'submitted' : 'draft', requestId },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'proposals');
  }
}
