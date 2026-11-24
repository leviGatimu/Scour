import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { Imports } from '@/components/operator/imports';
import { kigaliToday } from '@/server/api/http';
import { checkDb } from '@/server/auth/actor';
import { sessionDb } from '@/server/auth/client';
import { browseCatalogue } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Bulk import', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ImportsPage() {
  const db = await sessionDb();
  const { data: u } = await db.auth.getUser();
  if (!u.user) redirect('/sign-in?next=/imports');
  const { data: batches, error } = await db
    .from('import_batches')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  checkDb(error);
  const ids = (batches ?? []).map((b) => b.id);
  const rows = ids.length
    ? await db.from('import_rows').select('*').in('batch_id', ids).limit(2500)
    : { data: [], error: null };
  checkDb(rows.error);
  const records = await browseCatalogue({ level: null, areaId: null }, kigaliToday(), 500);
  return (
    <>
      <TaskHeading
        title="Bulk import"
        description="Stage permitted rows for your school, check validation, then submit them for independent review. Nothing is published from here."
      />
      <Imports records={records} initial={{ batches: batches ?? [], rows: rows.data ?? [] }} />
    </>
  );
}
