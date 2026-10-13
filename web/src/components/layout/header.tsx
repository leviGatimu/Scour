import Link from 'next/link';
import { GuideMark } from '../ui/guide';
import { NavLinks } from './nav-links';
import { SavedCount } from './saved-count';

export function Header({ environment }: { environment: 'synthetic' | 'production' }) {
  return (
    <>
      {environment === 'synthetic' && (
        <p className="bg-[#eaf2e9] px-4 py-1.5 text-center text-xs text-[#365b54]">
          Demonstration catalogue · All schools and facts are fictional · No AI is connected
        </p>
      )}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="container-page flex min-h-[72px] flex-wrap items-center gap-x-6 gap-y-2 py-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-heading text-[28px] font-black tracking-[-0.05em]"
            aria-label="Scour home"
          >
            <GuideMark size={42} tile />
            <span>Scour</span>
          </Link>
          <NavLinks />
          <div className="ml-auto flex items-center gap-1">
            <SavedCount />
            <Link
              href="/for-schools"
              className="hidden rounded-[12px] px-3 py-2 text-[13px] font-extrabold hover:bg-soft sm:inline-flex"
            >
              For schools
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
