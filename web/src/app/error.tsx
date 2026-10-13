'use client';
import { Button, ButtonLink } from '@/components/ui/button';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="container-page py-16 text-center">
      <h1 className="text-3xl">Something went wrong on our side.</h1>
      <p className="mx-auto mt-3 max-w-lg text-muted">
        Nothing you entered was lost from this tab. Try again, or continue with another page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <ButtonLink href="/">Go to the home page</ButtonLink>
      </div>
    </main>
  );
}
