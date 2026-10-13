import { z } from 'zod';
import { fetchOfferings } from '@/server/catalogue/repository';
import { kigaliToday } from '@/server/api/http';
import { CorrectionForm } from '@/components/correction-form';
import { PageHeading } from '@/components/ui/page-heading';
import { ButtonLink } from '@/components/ui/button';
export const dynamic = 'force-dynamic';
export default async function ReportPage({ searchParams }: PageProps<'/report'>) {
  const p = await searchParams;
  const id = z.uuid().safeParse(p.offering);
  const records = id.success ? await fetchOfferings([id.data], kigaliToday()) : [];
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Report a school fact"
        description={
          records[0]
            ? records[0].institution.name + ' · ' + records[0].programmeName
            : 'Choose a school profile, then use its correction link.'
        }
      />
      <div className="py-8">
        {records[0] ? (
          <CorrectionForm offeringId={records[0].offeringId} />
        ) : (
          <ButtonLink href="/schools">Find the school profile</ButtonLink>
        )}
      </div>
    </main>
  );
}
