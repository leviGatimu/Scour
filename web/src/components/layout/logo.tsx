import Link from 'next/link';
import { GuideMark } from '../ui/guide';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Scour home"
      className="flex shrink-0 items-center gap-2 rounded-[12px] font-heading font-black tracking-[-0.05em]"
    >
      <GuideMark size={compact ? 34 : 40} tile />
      {/* The link is named by aria-label, so the wordmark can give way on the narrowest phones. */}
      <span className={`max-[399px]:hidden ${compact ? 'text-[22px]' : 'text-[26px]'}`}>Scour</span>
    </Link>
  );
}
