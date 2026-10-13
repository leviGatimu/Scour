import type { Metadata } from 'next';
import { SearchWorkspace } from '@/components/search/search-workspace';
import { Notice } from '@/components/ui/notice';
import { EDUCATION_LEVELS, type EducationLevel } from '@/domain/catalogue';
import { fetchAreas } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Ask Scour' };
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
      <main id="main" className="container-page py-12">
        <h1 className="text-3xl">Ask Scour</h1>
        <div className="mt-6">
          <Notice tone="error" role="alert" title="Search is temporarily unavailable">
            We couldn’t reach the school catalogue, so we won’t show any results rather than guess. Please try
            again shortly.
          </Notice>
        </div>
      </main>
    );
  }

  return (
    <main id="main" className="container-page py-8">
      <h1 className="sr-only">Ask Scour</h1>
      <SearchWorkspace areas={areas} initialLevel={initialLevel} />
    </main>
  );
}
