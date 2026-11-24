import type { Metadata } from 'next';
import { ShortlistView } from '@/components/shortlist-view';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Saved schools' };

export default function ShortlistPage() {
  return (
    <>
      <PageHeading
        title="Saved schools"
        description="Hold useful options while you explore. Nothing here is sent anywhere, and it stays only in this browser tab."
        crumbs={[{ label: 'Find a school', href: '/schools' }, { label: 'Saved schools' }]}
      />
      <div className="container-page py-10">
        <ShortlistView />
      </div>
    </>
  );
}
