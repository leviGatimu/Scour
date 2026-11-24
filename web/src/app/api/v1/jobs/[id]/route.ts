import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceBudget } from '@/server/api/budget';
import { handleError, HttpError, newRequestId } from '@/server/api/http';
import { checkRpc } from '@/server/api/action';
import { publicDb } from '@/server/db/public-client';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = newRequestId();
  try {
    await enforceBudget('public');
    const id = z.uuid().safeParse((await params).id);
    if (!id.success) throw new HttpError(404, 'not_found', 'This vacancy is not available.');
    const { data, error } = await publicDb().rpc('public_vacancy', { p_id: id.data });
    checkRpc(error);
    if (!data) throw new HttpError(404, 'not_found', 'This vacancy is not available.');
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'job');
  }
}
