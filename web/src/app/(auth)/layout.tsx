import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Icon } from '@/components/ui/icon';

/** Focused authentication shell: one task, a way back, no marketing navigation. */
export default function AuthShell({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex flex-1 flex-col bg-cream">
      <header className="container-page flex min-h-[68px] items-center justify-between gap-4">
        <Logo />
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-[12px] px-3 text-[13px] font-bold text-muted hover:bg-white/60 hover:text-ink"
        >
          <Icon name="back" /> Back to Scour
        </Link>
      </header>
      <main
        id="main"
        className="container-page flex flex-1 items-start justify-center pt-4 pb-16 md:items-center md:pt-0"
      >
        {children}
      </main>
    </div>
  );
}
