import { redirect } from 'next/navigation';
import { sessionDb } from '@/server/auth/client';
import { loadWorkspace } from '@/server/auth/workspace';
import { browseCatalogue } from '@/server/catalogue/repository';
import { kigaliToday } from '@/server/api/http';
import { Review } from '@/components/operator/review';
import { PageHeading } from '@/components/ui/page-heading';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const db = await sessionDb();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/sign-in?next=/review');
  const [initial, records] = await Promise.all([
    loadWorkspace(db, data.user.id),
    browseCatalogue({ level: null, areaId: null }, kigaliToday(), 500),
  ]);
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Independent review workspace"
        description="Check authority, inspect reviewed evidence and publish versioned facts."
        guide={false}
      />
      <Review records={records} initial={initial} />
    </main>
  );
}
