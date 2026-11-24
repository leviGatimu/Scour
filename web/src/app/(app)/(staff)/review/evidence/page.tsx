import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { Evidence } from '@/components/operator/evidence';
import { kigaliToday } from '@/server/api/http';
import { sessionDb } from '@/server/auth/client';
import { browseCatalogue } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Source evidence' };
export const dynamic = 'force-dynamic';

export default async function EvidencePage() {
  const db = await sessionDb();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/sign-in?next=/review/evidence');
  const records = await browseCatalogue({ level: null, areaId: null }, kigaliToday(), 500);
  const schools = [
    ...new Map(
      records.map((r) => [r.institution.id, { id: r.institution.id, name: r.institution.name }]),
    ).values(),
  ];
  return (
    <>
      <TaskHeading
        crumbs={[{ label: 'Claims and publication', href: '/review' }]}
        title="Record reviewed evidence"
        description="Document current, applicable evidence for an assigned institution before a proposed change is decided."
      />
      <Evidence schools={schools} />
    </>
  );
}
