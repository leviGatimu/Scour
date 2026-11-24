import Link from 'next/link';
import { SessionAccount } from './account-menu';
import { Logo } from './logo';
import { MobileNav, NavLinks } from './nav-links';
import { SavedCount } from './saved-count';

export function DemoBanner({ assistantConnected }: { assistantConnected: boolean }) {
  return (
    <p className="bg-[#eaf2e9] px-4 py-1.5 text-center text-xs text-[#365b54]">
      Demonstration: all schools, people and facts are fictional ·{' '}
      {assistantConnected ? 'AI assistant connected' : 'Sentence search uses labelled keyword rules, not AI'}
    </p>
  );
}

/** Public discovery header. Private workspaces use AppHeader instead. */
export function Header({ hasSessionCookie }: { hasSessionCookie: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="container-page flex min-h-[68px] items-center gap-3 md:gap-6">
        <MobileNav />
        <Logo />
        <NavLinks />
        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/for-schools"
            className="hidden min-h-11 items-center rounded-[12px] px-3 text-[13px] font-bold text-muted hover:bg-soft hover:text-ink lg:inline-flex"
          >
            For schools
          </Link>
          <SavedCount />
          <SessionAccount hasSessionCookie={hasSessionCookie} />
        </div>
      </div>
    </header>
  );
}
