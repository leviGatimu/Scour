import type { Metadata } from 'next';
import { ClearData } from '@/components/clear-data';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Your data in this tab"
        description="Scour keeps your request, needs, shortlist and comparison in this browser tab only. Closing the tab clears them; you can also clear them now."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Settings' }]}
      />
      <div className="py-8">
        <ClearData />
      </div>
    </main>
  );
}
