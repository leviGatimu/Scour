import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { MAX_REQUEST_TEXT } from '@/domain/basic-reader';
import { handleError, newRequestId, readJson } from '@/server/api/http';
import { activeExtractor } from '@/server/assistant/extractor';

export const dynamic = 'force-dynamic';

const interpretRequestSchema = z
  .object({
    requestId: z.uuid(),
    text: z.string().trim().min(3, 'Describe what you need in a few words.').max(MAX_REQUEST_TEXT),
    needsVersion: z.number().int().min(1).max(1_000_000),
  })
  .strict();

/** POST /api/v1/interpret — proposes canonical needs from a sentence. The visitor reviews them before search. */
export async function POST(request: Request) {
  let requestId = newRequestId();
  try {
    await enforceBudget('public');
    const body = await readJson(request, interpretRequestSchema);
    requestId = body.requestId;
    const extraction = await activeExtractor().extract(body.text, body.needsVersion);
    return NextResponse.json({ requestId, ...extraction }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return handleError(err, requestId, 'interpret');
  }
}
