'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/search', label: 'Ask Scour' },
  { href: '/schools', label: 'Explore schools' },
  { href: '/compare', label: 'Compare' },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="order-last w-full overflow-x-auto md:order-none md:w-auto">
      <ul className="flex gap-1 text-[13px] font-bold md:gap-4">
        {LINKS.map((l) => {
          const current = path === l.href || path.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={current ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center px-2 whitespace-nowrap ${current ? 'text-teal-dark shadow-[inset_0_-3px_0_var(--color-teal)]' : 'hover:text-teal-dark'}`}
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
