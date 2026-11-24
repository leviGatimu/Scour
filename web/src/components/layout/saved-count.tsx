'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { shortlist } from '@/lib/selection';
import { Icon } from '../ui/icon';

export function SavedCount() {
  const saved = shortlist.use();
  const path = usePathname();
  return (
    <Link
      href="/shortlist"
      aria-current={path === '/shortlist' ? 'page' : undefined}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-[12px] px-2.5 text-[13px] font-extrabold hover:bg-soft aria-[current=page]:bg-soft"
    >
      <Icon name="heart" className={`size-4 ${saved.length ? 'fill-coral text-coral' : ''}`} />
      <span className="sr-only sm:not-sr-only">Saved</span>
      <span className="min-w-6 rounded-full bg-soft px-1.5 text-center text-xs text-teal-dark">
        {saved.length}
        <span className="sr-only"> saved schools</span>
      </span>
    </Link>
  );
}
