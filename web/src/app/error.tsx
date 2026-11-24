'use client';
import { Logo } from '@/components/layout/logo';
import { Button, ButtonLink } from '@/components/ui/button';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col bg-cream">
      <header className="container-page flex min-h-[68px] items-center">
        <Logo />
      </header>
      <main id="main" className="container-page grid flex-1 place-items-center py-16">
        <div className="grid max-w-xl justify-items-center gap-4 text-center" role="alert">
          <h1 className="text-[clamp(28px,4vw,40px)]">Something went wrong on our side.</h1>
          <p className="text-[15px] leading-7 text-muted">
            Nothing was changed by this error. Try again, or continue from another page.
            {error.digest && (
              <span className="mt-2 block text-xs">
                Reference for support: <code>{error.digest}</code>
              </span>
            )}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button variant="primary" onClick={reset}>
              Try again
            </Button>
            <ButtonLink href="/">Go to the home page</ButtonLink>
          </div>
        </div>
      </main>
    </div>
  );
}
