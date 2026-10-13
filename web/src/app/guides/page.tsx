import { PageHeading } from '@/components/ui/page-heading';
import { ButtonLink } from '@/components/ui/button';
export const metadata = { title: 'Choosing with clearer information' };
export default function Page() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Choosing with clearer information"
        description="Use facts, keep uncertainty visible and confirm the details with each school."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Guides' }]}
      />
      <div className="grid max-w-3xl gap-5 py-8">
        {[
          [
            'Start with your essentials',
            'State the education stage, area, day or boarding preference and budget period. Keep needs that cannot be checked visible; you decide whether to evaluate a partial request.',
          ],
          [
            'Check the full compulsory cost',
            'Compare amounts only within the same currency and period. An unknown charge is not free. Fees may differ by campus, programme and intake; ask the school to confirm the current applicable schedule.',
          ],
          [
            'Read what evidence can establish',
            'A source and review date show where a published fact comes from. They do not guarantee a place, admission or teaching quality. Entry minimums are published rules, not admission probabilities.',
          ],
          [
            'Prepare a conversation',
            'Bring your comparison and questions about costs, entry, support and daily school life. Use a reviewed contact and confirm the visit directly with the school.',
          ],
        ].map(([title, text]) => (
          <section key={title} className="rounded-[18px] border border-line bg-field p-5">
            <h2 className="text-xl">{title}</h2>
            <p className="mt-2 text-sm leading-7 text-muted">{text}</p>
          </section>
        ))}
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/visit">Prepare visit questions</ButtonLink>
          <ButtonLink href="/search" variant="primary">
            Find your options
          </ButtonLink>
        </div>
        <p className="text-xs text-muted">
          General product guidance for the development build. Specific local admissions, language and policy
          content requires qualified review before release.
        </p>
      </div>
    </main>
  );
}
