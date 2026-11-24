import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceBudget } from '@/server/api/budget';
import { handleError, HttpError, newRequestId } from '@/server/api/http';
import { checkRpc } from '@/server/api/action';
import { publicDb } from '@/server/db/public-client';

/** Public and non-personal: which intakes accept introductions and whether a partner disclosure applies. */
export async function GET(request: Request) {
  const requestId = newRequestId();
  try {
    await enforceBudget('public');
    const offering = z.uuid().safeParse(new URL(request.url).searchParams.get('offering'));
    if (!offering.success) throw new HttpError(422, 'invalid_request', 'Choose a programme first.');
    const { data, error } = await publicDb().rpc('referral_options', { p_offering: offering.data });
    checkRpc(error);
    return NextResponse.json({ intakes: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'referral_options');
  }
}
