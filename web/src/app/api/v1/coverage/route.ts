import { NextResponse } from 'next/server';
import { handleError, newRequestId } from '@/server/api/http';
import { fetchCoverage } from '@/server/catalogue/repository';
import { serverEnv } from '@/server/env';

export const dynamic = 'force-dynamic';

/** GET /api/v1/coverage — what this catalogue actually contains. Never a national count. */
export async function GET() {
  const requestId = newRequestId();
  try {
    const rows = await fetchCoverage();
    return NextResponse.json({
      environment: serverEnv().SCOUR_ENVIRONMENT,
      rows,
      note:
        serverEnv().SCOUR_ENVIRONMENT === 'synthetic'
          ? 'Fictional demonstration catalogue. It does not describe real schools or real national coverage.'
          : 'Published records only. Areas and levels not listed are not covered yet; that does not mean no schools exist there.',
    });
  } catch (err) {
    return handleError(err, requestId, 'coverage');
  }
}
