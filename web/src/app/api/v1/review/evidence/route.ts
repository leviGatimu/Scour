import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireActor, requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, newRequestId, readJson } from '@/server/api/http';
import { enforceBudget } from '@/server/api/budget';
import { serverEnv } from '@/server/env';
const schema = z
  .object({
    institutionId: z.uuid(),
    title: z.string().trim().min(2).max(300),
    summary: z.string().trim().min(10).max(2000),
    observed: z.iso.date(),
    effectiveFrom: z.iso.date().nullable(),
    effectiveTo: z.iso.date().nullable(),
    reviewDue: z.iso.date(),
    sourceReference: z.string().trim().min(5).max(500),
    permissionNote: z.string().trim().min(10).max(2000),
  })
  .strict();
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const b = await readJson(request, schema);
    const { data, error } = await db.rpc('record_reviewed_evidence', {
      p_institution: b.institutionId,
      p_title: b.title,
      p_summary: b.summary,
      p_rights: serverEnv().SCOUR_ENVIRONMENT === 'synthetic' ? 'synthetic' : 'permitted',
      p_observed: b.observed,
      p_effective_from: b.effectiveFrom,
      p_effective_to: b.effectiveTo,
      p_review_due: b.reviewDue,
      p_source_reference: b.sourceReference,
      p_permission_note: b.permissionNote,
    });
    checkDb(error);
    return NextResponse.json(
      { id: data, requestId },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'review_evidence');
  }
}
