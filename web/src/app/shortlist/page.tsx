import type { Metadata } from 'next';
import { ShortlistView } from '@/components/shortlist-view';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Your shortlist' };

export default function ShortlistPage() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Your shortlist"
        description="A place to hold useful options while you explore. Nothing here is sent anywhere."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Shortlist' }]}
      />
      <div className="py-8">
        <ShortlistView />
      </div>
    </main>
  );
}
