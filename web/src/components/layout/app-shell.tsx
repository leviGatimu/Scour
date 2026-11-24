'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { spaceKeyFor, spacesFor } from '@/lib/spaces';
import { Icon, type IconName } from '../ui/icon';
import { Drawer, Dropdown, MenuHeading } from '../ui/overlay';
import { AccountMenu, SignInLink, SpaceLinks, type SignedIn } from './account-menu';
import { Logo } from './logo';

const SPACE_TITLE: Record<string, string> = {
  account: 'Your account',
  family: 'School introductions',
  teacher: 'Teaching',
  claims: 'School claims',
  staff: 'Scour staff',
};

/**
 * Header for every private space. It is identical in each space so a person with several roles always
 * knows where they are, can switch explicitly, and has one fixed way back to public discovery.
 */
export function AppHeader({ account }: { account: SignedIn | null }) {
  const path = usePathname();
  const key = spaceKeyFor(path);
  const spaces = account ? spacesFor(account) : [];
  const currentLabel = spaces.find((s) => s.key === key)?.label ?? SPACE_TITLE[key] ?? 'Your account';
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-field/95 backdrop-blur">
      <div className="container-app flex min-h-[60px] items-center gap-2 md:gap-4">
        <Logo compact />
        <span aria-hidden className="hidden h-6 w-px bg-line sm:block" />
        {account && (
          <div className="min-w-0">
            <Dropdown
              align="start"
              label={`Current space: ${currentLabel}. Switch space`}
              button={<span className="max-w-[38vw] truncate sm:max-w-[260px]">{currentLabel}</span>}
            >
              <ul className="grid gap-0.5">
                <li>
                  <Link
                    href="/account"
                    aria-current={key === 'account' ? 'page' : undefined}
                    className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-bold hover:bg-soft aria-[current=page]:bg-soft"
                  >
                    <Icon name="home" className="size-4 text-teal-dark" /> Account home
                  </Link>
                </li>
              </ul>
              <MenuHeading>Switch to</MenuHeading>
              <SpaceLinks spaces={spaces} current={key} />
              <div className="mt-2 border-t border-line pt-2">
                <Link
                  href="/workspace"
                  aria-current={key === 'claims' ? 'page' : undefined}
                  className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm hover:bg-soft aria-[current=page]:bg-soft"
                >
                  <Icon name="plus" className="size-4 text-teal-dark" />
                  <span>
                    <span className="block font-bold">Claim a school</span>
                    <span className="block text-xs text-muted">Or follow a claim you submitted</span>
                  </span>
                </Link>
              </div>
            </Dropdown>
          </div>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/schools"
            className="inline-flex min-h-11 items-center gap-2 rounded-[12px] px-3 text-[13px] font-bold text-muted hover:bg-soft hover:text-ink"
          >
            <Icon name="search" />
            <span className="hidden md:inline">Explore schools</span>
            <span className="sr-only md:hidden">Explore schools</span>
          </Link>
          {account ? <AccountMenu account={account} current={key} /> : <SignInLink />}
        </div>
      </div>
    </header>
  );
}

export interface NavItem {
  href: string;
  label: string;
  icon?: IconName;
  /** Only the exact path is current (for overview pages whose children have their own entries). */
  exact?: boolean;
  /** Extra path prefixes that belong to this entry. */
  also?: string[];
}

function useCurrent() {
  const path = usePathname();
  return (i: NavItem) => {
    if (i.exact) return path === i.href;
    return [i.href, ...(i.also ?? [])].some((h) => path === h || path.startsWith(`${h}/`));
  };
}

/**
 * Compact space bar for small spaces (account, family, teacher): a title and up to five tabs. The content
 * area is the page's main landmark.
 */
export function TabbedSpace({
  eyebrow,
  title,
  items,
  children,
}: {
  eyebrow: string;
  title: string;
  items: NavItem[];
  children: ReactNode;
}) {
  const current = useCurrent();
  return (
    <>
      <div className="border-b border-line bg-field">
        <div className="container-app pt-4">
          <p className="text-[11px] font-extrabold tracking-wide text-teal-dark uppercase">{eyebrow}</p>
          <p className="font-heading text-xl font-black">{title}</p>
          {items.length > 1 && (
            <nav aria-label={`${title} sections`} className="relative -mx-1 mt-2 overflow-x-auto">
              <ul className="flex min-w-max gap-1 px-1">
                {items.map((i) => (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      aria-current={current(i) ? 'page' : undefined}
                      className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-bold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:text-teal-dark aria-[current=page]:shadow-[inset_0_-3px_0_var(--color-teal)]"
                    >
                      {i.icon && <Icon name={i.icon} />}
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {items.length <= 1 && <div className="h-4" />}
        </div>
      </div>
      <main id="main" className="container-app flex-1 py-6 md:py-8">
        {children}
      </main>
    </>
  );
}

/**
 * Sidebar space for school and staff work: stable scope at the top, grouped task links, and a drawer on
 * phones. Navigation only lists what the server says this person may do; the pages enforce it again.
 */
export function SidebarSpace({
  eyebrow,
  title,
  context,
  groups,
  children,
}: {
  eyebrow: string;
  title: string;
  context?: ReactNode;
  groups: { label?: string; items: NavItem[] }[];
  children: ReactNode;
}) {
  const current = useCurrent();
  const [open, setOpen] = useState(false);
  const all = groups.flatMap((g) => g.items);
  const nav = (
    <nav aria-label={`${eyebrow} navigation`}>
      {groups.map((g, gi) => (
        <div key={g.label ?? gi} className={gi > 0 ? 'mt-4' : ''}>
          {g.label && (
            <p className="px-3 pb-1 text-[11px] font-extrabold tracking-wide text-muted uppercase">
              {g.label}
            </p>
          )}
          <ul className="grid gap-0.5">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={current(i) ? 'page' : undefined}
                  className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-bold text-ink hover:bg-soft aria-[current=page]:bg-teal aria-[current=page]:text-white"
                >
                  {i.icon && <Icon name={i.icon} className="size-4 opacity-80" />}
                  <span className="min-w-0 break-words">{i.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
  const scope = (
    <div className="px-3">
      <p className="text-[11px] font-extrabold tracking-wide text-teal-dark uppercase">{eyebrow}</p>
      <p className="mt-0.5 font-heading text-lg leading-tight font-black break-words">{title}</p>
      {context && <div className="mt-1.5 text-xs leading-5 text-muted">{context}</div>}
    </div>
  );
  return (
    <div className="container-app grid flex-1 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
      <aside className="hidden border-r border-line py-6 pr-4 lg:block">
        <div className="sticky top-[84px] grid gap-5">
          {scope}
          {nav}
        </div>
      </aside>
      <div className="flex items-center justify-between gap-3 border-b border-line py-2 lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold">{title}</p>
          <p className="truncate text-xs text-muted">{all.find(current)?.label ?? eyebrow}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[12px] border border-line bg-field px-3 text-[13px] font-extrabold hover:bg-soft"
        >
          <Icon name="menu" /> Menu
        </button>
        <Drawer open={open} onClose={() => setOpen(false)} title={eyebrow}>
          <div className="grid gap-5">
            {scope}
            {nav}
          </div>
        </Drawer>
      </div>
      <main id="main" className="min-w-0 py-6 md:py-8">
        {children}
      </main>
    </div>
  );
}

/** Task heading inside a workspace: smaller than public headings, with a clear primary action area. */
export function TaskHeading({
  title,
  description,
  actions,
  crumbs = [],
  status,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  crumbs?: { label: string; href: string }[];
  status?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2 text-xs">
            <ol className="flex flex-wrap items-center gap-1.5 text-muted">
              {crumbs.map((c) => (
                <li key={c.href} className="flex items-center gap-1.5">
                  <Link href={c.href} className="font-bold text-teal-dark underline-offset-2 hover:underline">
                    {c.label}
                  </Link>
                  <Icon name="next" className="size-3" />
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[clamp(24px,2.4vw,30px)] break-words">{title}</h1>
          {status}
        </div>
        {description && <div className="mt-1.5 max-w-3xl text-sm leading-6 text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
