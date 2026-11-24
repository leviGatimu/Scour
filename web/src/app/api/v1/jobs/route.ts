import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceBudget } from '@/server/api/budget';
import { handleError, HttpError, newRequestId } from '@/server/api/http';
import { checkRpc } from '@/server/api/action';
import { publicDb } from '@/server/db/public-client';

const filters = z.object({
  subject: z.string().trim().max(60).optional(),
  level: z.enum(['nursery', 'primary', 'secondary', 'tvet', 'university']).optional(),
  area: z
    .string()
    .regex(/^[a-z0-9-]+(\/[a-z0-9-]+)?$/)
    .optional(),
  contract: z.enum(['permanent', 'fixed_term', 'part_time', 'temporary']).optional(),
  school: z
    .string()
    .regex(/^[a-z0-9-]{1,120}$/)
    .optional(),
  includeClosed: z.enum(['true', 'false']).optional(),
});

/** Public vacancy search. Drafts, moderation queues and cancelled vacancies never appear. */
export async function GET(request: Request) {
  const requestId = newRequestId();
  try {
    await enforceBudget('public');
    const parsed = filters.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) throw new HttpError(422, 'invalid_request', 'Check the job filters.');
    const f = parsed.data;
    const { data, error } = await publicDb().rpc('public_vacancies', {
      p_subject: f.subject || null,
      p_level: f.level ?? null,
      p_area: f.area ?? null,
      p_contract: f.contract ?? null,
      p_institution_slug: f.school ?? null,
      p_include_closed: f.includeClosed === 'true',
      p_limit: 100,
    });
    checkRpc(error);
    return NextResponse.json({ jobs: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'jobs');
  }
}
