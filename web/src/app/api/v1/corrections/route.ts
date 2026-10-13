import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { publicDb } from '@/server/db/public-client';
import { requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, newRequestId, readJson } from '@/server/api/http';
const schema = z
  .object({
    offeringId: z.uuid(),
    fact: z.string().trim().min(2).max(100),
    description: z.string().trim().min(10).max(2000),
    sourceNote: z.string().trim().max(1000).nullable(),
  })
  .strict();
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    await enforceBudget('correction');
    requireSameOrigin(request);
    const b = await readJson(request, schema);
    const { data, error } = await publicDb().rpc('submit_correction', {
      p_offering: b.offeringId,
      p_fact: b.fact,
      p_description: b.description,
      p_source: b.sourceNote,
    });
    checkDb(error);
    return NextResponse.json(
      { reference: data, status: 'received', requestId },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'correction');
  }
}
