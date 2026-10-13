import { enforceBudget } from '@/server/api/budget';
import { parseImportCsv } from '@/domain/import-csv';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireActor, requireSameOrigin, checkDb } from '@/server/auth/actor';
import { handleError, HttpError, newRequestId, readJson } from '@/server/api/http';
import type { Json } from '@/server/db/database.types';
const schema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('stage_csv'),
      institutionId: z.uuid(),
      sourceNote: z.string().trim().min(10).max(2000),
      csv: z.string().min(1).max(12000),
    })
    .strict(),
  z
    .object({
      action: z.literal('stage'),
      institutionId: z.uuid(),
      sourceNote: z.string().trim().min(10).max(2000),
      rows: z.array(z.unknown()).min(1).max(50),
    })
    .strict(),
  z.object({ action: z.literal('submit'), batchId: z.uuid() }).strict(),
]);
export async function GET() {
  const requestId = newRequestId();
  try {
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const { data, error } = await db
      .from('import_batches')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    checkDb(error);
    const ids = (data ?? []).map((b) => b.id);
    const rows = ids.length
      ? await db.from('import_rows').select('*').in('batch_id', ids).order('row_number').limit(2500)
      : { data: [], error: null };
    checkDb(rows.error);
    return NextResponse.json(
      { batches: data, rows: rows.data },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'imports');
  }
}
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const b = await readJson(request, schema);
    let csvRows: Record<string, unknown>[] = [];
    if (b.action === 'stage_csv') {
      try {
        csvRows = parseImportCsv(b.csv);
      } catch (e) {
        throw new HttpError(422, 'invalid_csv', e instanceof Error ? e.message : 'CSV format is invalid.');
      }
    }
    const result =
      b.action !== 'submit'
        ? await db.rpc('stage_import', {
            p_institution: b.institutionId,
            p_source: b.sourceNote,
            p_rows: (b.action === 'stage_csv' ? csvRows : b.rows) as Json,
          })
        : await db.rpc('submit_import', { p_batch: b.batchId });
    checkDb(result.error);
    return NextResponse.json({ id: result.data, requestId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'imports');
  }
}
