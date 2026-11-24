import type { Metadata } from 'next';
import Link from 'next/link';
import { ClearData } from '@/components/clear-data';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Settings' };

/** Device data only. There are no stored account preferences or notification settings to show. */
export default function SettingsPage() {
  return (
    <>
      <PageHeading
        title="What this browser holds"
        description="Scour keeps a few things on this device to make browsing easier. Nothing here is linked to your account, and you can clear it at any time."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Settings' }]}
      />
      <div className="container-page grid max-w-3xl gap-6 py-10">
        <ClearData />
        <p className="text-sm text-muted">
          Account details, two-factor authentication and sign-out are on your{' '}
          <Link href="/account" className="font-bold text-teal-dark underline">
            account page
          </Link>
          .
        </p>
      </div>
    </>
  );
}
