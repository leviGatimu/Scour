import { redirect } from 'next/navigation';
import { sessionDb } from '@/server/auth/client';
import { checkDb } from '@/server/auth/actor';
import { PageHeading } from '@/components/ui/page-heading';
import { Corrections } from '@/components/operator/corrections';
import { ButtonLink } from '@/components/ui/button';
export const dynamic = 'force-dynamic';
export default async function CorrectionsPage() {
  const db = await sessionDb();
  const { data: u } = await db.auth.getUser();
  if (!u.user) redirect('/sign-in?next=/review');
  const { data, error } = await db
    .from('correction_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  checkDb(error);
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Correction review"
        description="Triage harmful inaccuracies and keep evidence decisions traceable."
        guide={false}
        actions={<ButtonLink href="/review">Back to review workspace</ButtonLink>}
      />
      <Corrections initial={data ?? []} />
    </main>
  );
}
