import type { Metadata } from 'next';
import { CompareView } from '@/components/compare-view';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Compare schools' };

export default function ComparePage() {
  return (
    <>
      <PageHeading
        title="Compare schools side by side"
        description="Up to three options. Different periods, currencies or programmes are called out, and unknown facts are never filled with guesses."
        crumbs={[{ label: 'Find a school', href: '/schools' }, { label: 'Compare' }]}
      />
      <div className="container-page py-10">
        <CompareView />
      </div>
    </>
  );
}
