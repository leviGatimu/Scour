import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { MAX_COMPARE, compareOfferings } from '@/domain/matching/compare';
import { handleError, kigaliToday, newRequestId, readJson } from '@/server/api/http';
import { fetchOfferings } from '@/server/catalogue/repository';

export const dynamic = 'force-dynamic';

const compareRequestSchema = z
  .object({
    requestId: z.uuid(),
    offeringIds: z
      .array(z.uuid())
      .min(1)
      .max(MAX_COMPARE, `Compare at most ${MAX_COMPARE} options at a time.`)
      .refine((ids) => new Set(ids).size === ids.length, 'Each option can be compared once.'),
    recurrence: z.enum(['per_term', 'per_year']).optional(),
  })
  .strict();

/** POST /api/v1/compare — at most three offerings, same facts and rules as search. */
export async function POST(request: Request) {
  let requestId = newRequestId();
  try {
    await enforceBudget('public');
    const body = await readJson(request, compareRequestSchema);
    requestId = body.requestId;
    const on = kigaliToday();
    const records = await fetchOfferings(body.offeringIds, on);
    const comparison = compareOfferings(body.offeringIds, records, on, body.recurrence);
    return NextResponse.json(
      { requestId, evaluatedOn: on, ...comparison },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return handleError(err, requestId, 'compare');
  }
}
