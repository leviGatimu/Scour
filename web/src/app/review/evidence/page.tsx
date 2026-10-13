import { redirect } from 'next/navigation';
import { sessionDb } from '@/server/auth/client';
import { browseCatalogue } from '@/server/catalogue/repository';
import { kigaliToday } from '@/server/api/http';
import { Evidence } from '@/components/operator/evidence';
import { PageHeading } from '@/components/ui/page-heading';
export const dynamic = 'force-dynamic';
export default async function Page() {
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
    <main id="main" className="container-page">
      <PageHeading
        title="Reviewed source intake"
        description="Document current applicable evidence before a proposed change."
        guide={false}
      />
      <Evidence schools={schools} />
    </main>
  );
}
