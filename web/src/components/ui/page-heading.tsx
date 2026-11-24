import Link from 'next/link';
import type { ReactNode } from 'react';
import { GuideMark } from './guide';
import { Icon } from './icon';

/**
 * Public page header band: breadcrumb, display heading, a short purpose line and the page's actions. Skoo
 * appears only where the page is about searching or guidance. Private workspaces use TaskHeading.
 */
export function PageHeading({
  title,
  description,
  crumbs = [],
  guide = false,
  actions,
  eyebrow,
  children,
}: {
  title: string;
  description?: ReactNode;
  crumbs?: { label: string; href?: string }[];
  guide?: boolean;
  actions?: ReactNode;
  eyebrow?: string;
  /** Extra content inside the band, such as a filter bar. */
  children?: ReactNode;
}) {
  return (
    <div className="bg-cream">
      <div className="container-page pt-6 pb-8 md:pt-8 md:pb-10">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4 text-xs">
            <ol className="flex flex-wrap items-center gap-1.5 text-muted">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-1.5">
                  {i > 0 && <Icon name="next" className="size-3" />}
                  {c.href ? (
                    <Link
                      href={c.href}
                      className="font-bold text-teal-dark underline-offset-2 hover:underline"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex items-end justify-between gap-8">
          <div className="min-w-0">
            {eyebrow && (
              <p className="mb-2 text-xs font-extrabold tracking-wide text-teal-dark uppercase">{eyebrow}</p>
            )}
            <h1 className="max-w-[820px] text-[clamp(30px,4vw,48px)] break-words">{title}</h1>
            {description && (
              <div className="mt-3 max-w-[680px] text-[15px] leading-7 text-muted">{description}</div>
            )}
            {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
          </div>
          {guide && <GuideMark size={112} tile className="hidden shrink-0 rotate-[4deg] md:grid" />}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}
