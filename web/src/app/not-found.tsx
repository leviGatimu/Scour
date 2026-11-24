import { Logo } from '@/components/layout/logo';
import { ButtonLink } from '@/components/ui/button';
import { GuideMark } from '@/components/ui/guide';

/**
 * Also shown for private records the visitor may not open (a school workspace without membership, someone
 * else's application), so the wording never confirms whether a record exists.
 */
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col bg-cream">
      <header className="container-page flex min-h-[68px] items-center">
        <Logo />
      </header>
      <main id="main" className="container-page grid flex-1 place-items-center py-16">
        <div className="grid max-w-xl justify-items-center gap-4 text-center">
          <GuideMark size={104} tile className="-rotate-3" />
          <h1 className="text-[clamp(28px,4vw,40px)]">We couldn’t find that page.</h1>
          <p className="text-[15px] leading-7 text-muted">
            The link may be old, the school may no longer be published, or the page is private to someone
            else. If it is your record, sign in with the account you used for it.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <ButtonLink href="/schools" variant="primary">
              Find a school
            </ButtonLink>
            <ButtonLink href="/account">Go to your account</ButtonLink>
          </div>
        </div>
      </main>
    </div>
  );
}
