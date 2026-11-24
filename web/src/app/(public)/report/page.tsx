import type { Metadata } from 'next';
import { z } from 'zod';
import { CorrectionForm } from '@/components/correction-form';
import { EmptyState } from '@/components/ui/data';
import { PageHeading } from '@/components/ui/page-heading';
import { kigaliToday } from '@/server/api/http';
import { fetchOfferings } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Report a school fact' };
export const dynamic = 'force-dynamic';

export default async function ReportPage({ searchParams }: PageProps<'/report'>) {
  const p = await searchParams;
  const id = z.uuid().safeParse(p.offering);
  const records = id.success ? await fetchOfferings([id.data], kigaliToday()).catch(() => []) : [];
  const record = records[0];
  return (
    <>
      <PageHeading
        title="Report a school fact"
        description={
          record
            ? `${record.institution.name} · ${record.programmeName}. A reviewer checks every report; nothing public changes until they do.`
            : 'Reports start from the school profile, so the right fact is attached.'
        }
        crumbs={
          record
            ? [
                { label: 'Find a school', href: '/schools' },
                {
                  label: record.institution.name,
                  href: `/schools/${record.institution.slug}?offering=${record.offeringId}`,
                },
                { label: 'Report a fact' },
              ]
            : [{ label: 'Home', href: '/' }, { label: 'Report a fact' }]
        }
      />
      <div className="container-page py-10">
        {record ? (
          <CorrectionForm offeringId={record.offeringId} />
        ) : (
          <EmptyState
            title="Choose the school first"
            action={{ href: '/schools', label: 'Find the school profile' }}
          >
            Open the school&apos;s profile and use “Report a fact that needs correction” in its Sources
            section.
          </EmptyState>
        )}
      </div>
    </>
  );
}
