import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { Review } from '@/components/operator/review';
import { kigaliToday } from '@/server/api/http';
import { sessionDb } from '@/server/auth/client';
import { loadWorkspace } from '@/server/auth/workspace';
import { browseCatalogue } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Claims and publication' };
export const dynamic = 'force-dynamic';

export default async function ReviewPage() {
  const db = await sessionDb();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/sign-in?next=/review');
  const [initial, records] = await Promise.all([
    loadWorkspace(db, data.user.id),
    browseCatalogue({ level: null, areaId: null }, kigaliToday(), 500),
  ]);
  return (
    <>
      <TaskHeading
        title="Claims and publication"
        description="Check school authority independently, inspect reviewed evidence, and publish versioned facts for your assigned institutions."
      />
      <Review records={records} initial={initial} />
    </>
  );
}
