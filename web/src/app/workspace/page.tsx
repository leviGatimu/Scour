import { redirect } from 'next/navigation';
import { sessionDb } from '@/server/auth/client';
import { loadWorkspace } from '@/server/auth/workspace';
import { browseCatalogue } from '@/server/catalogue/repository';
import { kigaliToday } from '@/server/api/http';
import { Workspace } from '@/components/operator/workspace';
import { PageHeading } from '@/components/ui/page-heading';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const db = await sessionDb();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/sign-in?next=/workspace');
  const [initial, records] = await Promise.all([
    loadWorkspace(db, data.user.id),
    browseCatalogue({ level: null, areaId: null }, kigaliToday(), 500),
  ]);
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Your school workspace"
        description="Claim authority, prepare changes and follow independent review."
        guide={false}
      />
      <Workspace records={records} initial={initial} />
    </main>
  );
}
