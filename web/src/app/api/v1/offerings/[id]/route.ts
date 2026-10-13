import { NextResponse } from 'next/server';
import { z } from 'zod';
import { errorResponse, handleError, kigaliToday, newRequestId } from '@/server/api/http';
import { fetchOfferings } from '@/server/catalogue/repository';

export const dynamic = 'force-dynamic';

/** GET /api/v1/offerings/{id} — published facts and evidence with a version ETag. */
export async function GET(request: Request, ctx: RouteContext<'/api/v1/offerings/[id]'>) {
  const requestId = newRequestId();
  try {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) {
      return errorResponse(404, {
        code: 'not_found',
        message: 'No published option has that identifier.',
        retryable: false,
        requestId,
      });
    }
    const on = kigaliToday();
    const [record] = await fetchOfferings([id], on);
    if (!record) {
      return errorResponse(404, {
        code: 'not_found',
        message: 'No published option has that identifier.',
        retryable: false,
        requestId,
      });
    }
    const etag = `W/"${record.offeringId}:${record.offeringVersion}:${record.institution.version}:${on}"`;
    if (request.headers.get('if-none-match') === etag)
      return new NextResponse(null, { status: 304, headers: { ETag: etag } });
    return NextResponse.json(
      { evaluatedOn: on, offering: record },
      { headers: { ETag: etag, 'Cache-Control': 'no-cache' } },
    );
  } catch (err) {
    return handleError(err, requestId, 'offering');
  }
}
