'use client';
import Link from 'next/link';
import { shortlist } from '@/lib/selection';
import { Icon } from '../ui/icon';

export function SavedCount() {
  const saved = shortlist.use();
  return (
    <Link
      href="/shortlist"
      className="inline-flex min-h-11 items-center gap-2 rounded-[12px] px-3 text-[13px] font-extrabold hover:bg-soft"
    >
      <Icon name="heart" />
      Saved
      <span className="rounded-full bg-soft px-2 text-xs text-teal-dark">
        {saved.length}
        <span className="sr-only"> schools in your shortlist</span>
      </span>
    </Link>
  );
}
