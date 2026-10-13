import { NextResponse } from 'next/server';
import { handleError, newRequestId } from '@/server/api/http';
import { fetchAreas } from '@/server/catalogue/repository';

export const dynamic = 'force-dynamic';

/** GET /api/v1/areas — Rwanda provinces and districts used for area needs. */
export async function GET() {
  const requestId = newRequestId();
  try {
    return NextResponse.json(
      { areas: await fetchAreas() },
      { headers: { 'Cache-Control': 'public, max-age=600' } },
    );
  } catch (err) {
    return handleError(err, requestId, 'areas');
  }
}
