'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { COMPARE_MAX, comparison } from '@/lib/selection';
import { Icon } from './ui/icon';

/**
 * Comparison tray: Compare is a selection task reached from cards and profiles, so once something is chosen
 * this keeps the way to the comparison in view. Sits above the phone action bars so it never covers them.
 */
export function CompareTray() {
  const items = comparison.use();
  const path = usePathname();
  if (items.length === 0 || path === '/compare') return null;
  return (
    <div
      role="region"
      aria-label="Comparison selection"
      className="fixed inset-x-4 bottom-[84px] z-30 mx-auto flex max-w-xl animate-rise items-center justify-between gap-3 rounded-[16px] bg-ink px-4 py-3 text-white shadow-[0_18px_40px_-18px_rgba(16,46,67,0.7)] lg:inset-x-auto lg:right-6 lg:bottom-6"
    >
      <p className="min-w-0 text-sm">
        <span className="block font-extrabold">
          Comparing {items.length} of {COMPARE_MAX}
        </span>
        <span className="block truncate text-xs text-[#cfe3dc]">{items.map((i) => i.name).join(' · ')}</span>
      </p>
      <Link
        href="/compare"
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[12px] bg-coral px-4 text-[13px] font-extrabold text-on-coral hover:bg-coral-hover"
      >
        <Icon name="compare" /> Open comparison
      </Link>
    </div>
  );
}
