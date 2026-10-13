import { redirect } from 'next/navigation';
import { sessionDb } from '@/server/auth/client';
import { checkDb } from '@/server/auth/actor';
import { browseCatalogue } from '@/server/catalogue/repository';
import { kigaliToday } from '@/server/api/http';
import { Imports } from '@/components/operator/imports';
import { PageHeading } from '@/components/ui/page-heading';
import { ButtonLink } from '@/components/ui/button';
export const dynamic = 'force-dynamic';
export default async function ImportsPage() {
  const db = await sessionDb();
  const { data: u } = await db.auth.getUser();
  if (!u.user) redirect('/sign-in');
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
    <main id="main" className="container-page">
      <PageHeading
        title="Import staging"
        description="Validate permitted source rows before proposals enter independent review."
        guide={false}
        actions={<ButtonLink href="/workspace">Back to workspace</ButtonLink>}
      />
      <Imports records={records} initial={{ batches: batches ?? [], rows: rows.data ?? [] }} />
    </main>
  );
}
