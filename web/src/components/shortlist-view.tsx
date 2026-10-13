'use client';
import Link from 'next/link';
import { shortlist } from '@/lib/selection';
import { SelectionControls } from './selection-controls';
import { ButtonLink } from './ui/button';
import { GuideMark } from './ui/guide';

export function ShortlistView() {
  const items = shortlist.use();
  if (items.length === 0) {
    return (
      <div className="rounded-[20px] border border-dashed border-[#c4d6cd] bg-[#f0f5ec] px-6 py-10 text-center">
        <GuideMark size={88} tile className="mx-auto" />
        <h2 className="mt-4 text-2xl">Your shortlist is empty.</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
          Use “Save” on a school to keep it here while you explore.
        </p>
        <ButtonLink href="/search" variant="primary" className="mt-4">
          Describe your needs
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">
        {items.length} saved in this browser tab. Saved schools are kept only in this tab and are cleared when
        you close it; they are not backed up or shared.
      </p>
      <ul className="grid gap-3">
        {items.map((o) => (
          <li
            key={o.offeringId}
            className="flex flex-col gap-3 rounded-[16px] border border-line bg-field p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <Link
              href={`/schools/${o.slug}?offering=${o.offeringId}`}
              className="font-heading text-lg font-black hover:underline"
            >
              {o.name}
            </Link>
            <SelectionControls compact option={o} />
          </li>
        ))}
      </ul>
      <div>
        <ButtonLink href="/compare" variant="teal">
          Compare selected
        </ButtonLink>
      </div>
    </div>
  );
}
