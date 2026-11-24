import { CompareTray } from '@/components/compare-tray';
import { DemoBanner, Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { serverEnv } from '@/server/env';
import { hasSessionCookie } from '@/server/auth/session-hint';

/** Public discovery shell: open to everyone, signed in or not. */
export default async function PublicLayout({ children }: LayoutProps<'/'>) {
  const { SCOUR_ENVIRONMENT: environment, SCOUR_ASSISTANT_PROVIDER: provider } = serverEnv();
  return (
    <>
      {environment === 'synthetic' && <DemoBanner assistantConnected={provider !== 'none'} />}
      <Header hasSessionCookie={await hasSessionCookie()} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer environment={environment} />
      <CompareTray />
    </>
  );
}
