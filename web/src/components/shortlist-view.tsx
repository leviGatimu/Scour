'use client';
import Link from 'next/link';
import { comparison, shortlist } from '@/lib/selection';
import { SelectionControls } from './selection-controls';
import { ButtonLink } from './ui/button';
import { EmptyState } from './ui/data';
import { Icon } from './ui/icon';
import { Notice } from './ui/notice';

/** The tab-scoped shortlist. It promises nothing about other devices or accounts. */
export function ShortlistView() {
  const items = shortlist.use();
  const compared = comparison.use();
  if (items.length === 0) {
    return (
      <EmptyState title="Nothing saved yet" action={{ href: '/schools', label: 'Find a school' }} guide>
        Use Save on any school to keep it here while you explore. Saved schools stay in this browser tab until
        you close it.
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-6">
      <Notice tone="info">
        {items.length} saved in this browser tab. They are not backed up or linked to an account, and they are
        cleared when the tab closes.
      </Notice>
      <ul className="divide-y divide-line overflow-hidden rounded-[18px] border border-line bg-field">
        {items.map((o) => (
          <li
            key={o.offeringId}
            className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <Link
              href={`/schools/${o.slug}?offering=${o.offeringId}`}
              className="flex min-w-0 items-center gap-2 font-heading text-lg font-black break-words hover:text-teal-dark"
            >
              {o.name} <Icon name="next" className="size-4 shrink-0" />
            </Link>
            <SelectionControls compact option={o} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <ButtonLink href="/compare" variant="teal">
          <Icon name="compare" /> Open comparison ({compared.length} of 3)
        </ButtonLink>
        <ButtonLink href="/visit">Prepare a visit</ButtonLink>
      </div>
    </div>
  );
}
