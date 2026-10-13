import type { Metadata } from 'next';
import { CompareView } from '@/components/compare-view';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Compare' };

export default function ComparePage() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="See the differences clearly."
        description="Compare up to three options. Different periods, currencies or programmes are shown explicitly; unknown facts are never filled with guesses."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Compare' }]}
      />
      <div className="py-8">
        <CompareView />
      </div>
    </main>
  );
}
