import { ButtonLink } from '@/components/ui/button';
import type { Metadata } from 'next';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'For schools' };

export default function ForSchoolsPage() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="For schools and institutions"
        description="Every published institution has a free page. Representatives can claim their page and propose updates, which are reviewed before publication."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'For schools' }]}
      />
      <div className="grid max-w-3xl gap-6 py-8 text-sm leading-7">
        <Notice tone="info" title="Local school workspace">
          Sign in, submit an authority claim and prepare updates for independent review. This demonstration
          uses fictional institutions and evidence.
        </Notice>
        <section>
          <ButtonLink href="/sign-in" variant="primary">
            Open school workspace
          </ButtonLink>
          <h2 className="mt-5 text-xl">How it works</h2>
          <ol className="mt-2 list-decimal pl-5">
            <li>Find your exact institution and campus, and submit a claim with your role.</li>
            <li>
              Scour checks your authority through an independently obtained official contact. A matching email
              domain alone is not enough.
            </li>
            <li>
              Once approved, you can draft changes for your institution only. Fee, programme and entry changes
              are reviewed with their evidence before they become public.
            </li>
          </ol>
        </section>
        <section>
          <h2 className="text-xl">Neutral by design</h2>
          <p className="mt-2">
            Payments, sponsorship or a richer profile can never buy a higher position in results or a verified
            label.
          </p>
        </section>
      </div>
    </main>
  );
}
