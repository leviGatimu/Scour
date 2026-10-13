import { ButtonLink } from '@/components/ui/button';
import { GuideMark } from '@/components/ui/guide';

export default function NotFound() {
  return (
    <main id="main" className="container-page py-16 text-center">
      <GuideMark size={96} tile className="mx-auto" />
      <h1 className="mt-6 text-3xl">We couldn’t find that page.</h1>
      <p className="mx-auto mt-3 max-w-lg text-muted">
        The link may be old, or the school page may no longer be published. Your shortlist in this tab is
        unchanged.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <ButtonLink href="/search" variant="primary">
          Describe your needs
        </ButtonLink>
        <ButtonLink href="/schools">Explore schools</ButtonLink>
      </div>
    </main>
  );
}
