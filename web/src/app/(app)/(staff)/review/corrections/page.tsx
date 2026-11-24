import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { Corrections } from '@/components/operator/corrections';
import { checkDb } from '@/server/auth/actor';
import { sessionDb } from '@/server/auth/client';

export const metadata: Metadata = { title: 'Corrections' };
export const dynamic = 'force-dynamic';

export default async function CorrectionsPage() {
  const db = await sessionDb();
  const { data: u } = await db.auth.getUser();
  if (!u.user) redirect('/sign-in?next=/review/corrections');
  const { data, error } = await db
    .from('correction_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  checkDb(error);
  return (
    <>
      <TaskHeading
        title="Correction reports"
        description="Triage reported inaccuracies against evidence and record a reasoned decision. Reports never change public facts on their own."
      />
      <Corrections initial={data ?? []} />
    </>
  );
}
