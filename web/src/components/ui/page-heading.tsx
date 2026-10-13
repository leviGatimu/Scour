import Link from 'next/link';
import type { ReactNode } from 'react';
import { GuideMark } from './guide';

export function PageHeading({
  title,
  description,
  crumbs = [],
  guide = true,
  actions,
}: {
  title: string;
  description?: ReactNode;
  crumbs?: { label: string; href?: string }[];
  guide?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-8 border-b border-line pt-8 pb-7 md:pt-9">
      <div className="min-w-0">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-3 text-xs">
            <ol className="flex flex-wrap gap-1.5 text-muted">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex gap-1.5">
                  {i > 0 && <span aria-hidden>/</span>}
                  {c.href ? (
                    <Link href={c.href} className="text-teal-dark underline-offset-2 hover:underline">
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
        <h1 className="max-w-[790px] text-[clamp(28px,3.5vw,43px)]">{title}</h1>
        {description && <div className="mt-3 max-w-[720px] text-sm leading-7 text-muted">{description}</div>}
        {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
      </div>
      {guide && <GuideMark size={120} tile className="hidden rotate-[4deg] md:grid" />}
    </div>
  );
}
