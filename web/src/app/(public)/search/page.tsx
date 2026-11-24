import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchWorkspace } from '@/components/search/search-workspace';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';
import { EDUCATION_LEVELS, type EducationLevel } from '@/domain/catalogue';
import { fetchAreas } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Describe what you need' };
export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  // Only a non-personal level preset is accepted from the URL; request text never travels in query strings.
  const { level } = await searchParams;
  const initialLevel =
    typeof level === 'string' && (EDUCATION_LEVELS as readonly string[]).includes(level)
      ? (level as EducationLevel)
      : null;

  let areas;
  try {
    const rows = await fetchAreas();
    const province = (id: string | null) => rows.find((r) => r.id === id)?.name ?? '';
    areas = rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      label: r.kind === 'district' ? `${r.name} (${province(r.parent_id)})` : r.name,
    }));
  } catch {
    return (
      <>
        <PageHeading title="Describe the school you need" />
        <div className="container-page py-10">
          <Notice tone="error" role="alert" title="Search is temporarily unavailable">
            We couldn’t reach the school catalogue, so we won’t show any results rather than guess. Please try
            again shortly, or{' '}
            <Link href="/schools" className="font-bold underline">
              browse schools
            </Link>
            .
          </Notice>
        </div>
      </>
    );
  }

  return <SearchWorkspace areas={areas} initialLevel={initialLevel} />;
}
