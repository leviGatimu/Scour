'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '../ui/icon';
import { Drawer } from '../ui/overlay';

// Approved primary navigation (Page and Journey Map). Search and comparison stay reachable from their
// contextual controls; they are not competing primary destinations.
export const PRIMARY = [
  { href: '/schools', label: 'Find a school', match: ['/schools', '/search', '/compare', '/shortlist'] },
  { href: '/jobs', label: 'Explore jobs', match: ['/jobs'] },
  { href: '/#how-it-works', label: 'How Scour works', match: [] as string[] },
];

function isCurrent(path: string, match: string[]) {
  return match.some((m) => path === m || path.startsWith(`${m}/`));
}

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-1 text-[14px] font-bold">
        {PRIMARY.map((l) => {
          const current = isCurrent(path, l.match);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={current ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-[10px] px-3 whitespace-nowrap ${
                  current ? 'bg-soft text-teal-dark' : 'hover:bg-soft/70 hover:text-teal-dark'
                }`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phone navigation: the same destinations in a drawer, plus the secondary links. */
export function MobileNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const row =
    'flex min-h-12 items-center justify-between rounded-[12px] px-3 text-[15px] font-bold hover:bg-soft aria-[current=page]:bg-soft aria-[current=page]:text-teal-dark';
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="grid size-11 place-items-center rounded-[12px] hover:bg-soft"
      >
        <Icon name="menu" className="size-6" label="Open menu" />
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Menu">
        <nav aria-label="Main">
          <ul className="grid gap-1">
            {PRIMARY.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isCurrent(path, l.match) ? 'page' : undefined}
                  className={row}
                >
                  {l.label} <Icon name="next" />
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-4 grid gap-1 border-t border-line pt-4">
            {[
              ['/search', 'Describe what you need'],
              ['/shortlist', 'Saved schools'],
              ['/compare', 'Compare schools'],
              ['/for-schools', 'For schools'],
              ['/guides', 'Choosing a school'],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href!} aria-current={path === href ? 'page' : undefined} className={row}>
                  {label} <Icon name="next" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Drawer>
    </div>
  );
}
