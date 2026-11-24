import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { Workspace, type WorkspaceTab } from '@/components/operator/workspace';
import { kigaliToday } from '@/server/api/http';
import { sessionDb } from '@/server/auth/client';
import { loadWorkspace } from '@/server/auth/workspace';
import { browseCatalogue } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Claims and profile changes', robots: { index: false } };
export const dynamic = 'force-dynamic';

const TABS: WorkspaceTab[] = ['claims', 'changes', 'history'];

export default async function WorkspacePage({ searchParams }: PageProps<'/workspace'>) {
  const raw = (await searchParams).tab;
  const tab = TABS.find((t) => t === raw) ?? null;
  const db = await sessionDb();
  const { data } = await db.auth.getUser();
  if (!data.user)
    redirect(`/sign-in?next=${encodeURIComponent(tab ? `/workspace?tab=${tab}` : '/workspace')}`);
  const [initial, records] = await Promise.all([
    loadWorkspace(db, data.user.id),
    browseCatalogue({ level: null, areaId: null }, kigaliToday(), 500),
  ]);
  return (
    <>
      <TaskHeading
        title="Claim your school or propose changes"
        description="Claim authority for your school, propose changes to its public facts, and follow independent review."
      />
      <Workspace records={records} initial={initial} tab={tab} />
    </>
  );
}
