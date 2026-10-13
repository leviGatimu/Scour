import { PageHeading } from '@/components/ui/page-heading';
import { Notice } from '@/components/ui/notice';
import { ButtonLink } from '@/components/ui/button';
import { VisitChecklist } from '@/components/visit-checklist';
export const metadata = { title: 'Prepare a school visit' };
export default function Page() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Prepare a school visit"
        description="Make room for the questions that matter to you."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Visit preparation' }]}
      />
      <div className="grid max-w-2xl gap-6 py-8">
        <Notice>
          Scour does not book visits or confirm admission. Arrange your visit directly through a reviewed
          school contact. Contacts in this demonstration are fictional and cannot be opened.
        </Notice>
        <VisitChecklist />
        <ButtonLink href="/shortlist">Review your shortlist</ButtonLink>
      </div>
    </main>
  );
}
