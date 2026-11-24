import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';
import { VisitChecklist } from '@/components/visit-checklist';

export const metadata: Metadata = { title: 'Prepare a school visit' };

export default function VisitPage() {
  return (
    <>
      <PageHeading
        title="Prepare a school visit"
        description="A short checklist of what to confirm, so the visit answers what matters to you."
        crumbs={[{ label: 'Choosing a school', href: '/guides' }, { label: 'Visit preparation' }]}
      />
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)]">
        <VisitChecklist />
        <div className="grid h-fit gap-4">
          <Notice>
            Scour does not book visits or confirm admission. Arrange the visit directly with the school.
            Contacts in this demonstration are fictional and cannot be opened.
          </Notice>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/shortlist">Your saved schools</ButtonLink>
            <ButtonLink href="/compare" variant="quiet">
              Compare schools
            </ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
