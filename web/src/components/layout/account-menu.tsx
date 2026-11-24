'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { spacesFor, type Space, type SpaceSource } from '@/lib/spaces';
import { Icon } from '../ui/icon';
import { Dropdown, MenuHeading } from '../ui/overlay';

const AUTH_PAGES = ['/sign-in', '/login', '/sign-up', '/verify-email', '/forgot-password', '/reset-password'];

export interface SignedIn extends SpaceSource {
  email: string | null;
}

/**
 * Public header account control. With no session cookie the server already knows this is a guest, so Sign in
 * renders immediately. With a cookie, a placeholder of the same size is shown until the session is confirmed,
 * so the header never flashes Sign in for a signed-in person or shows stale account details.
 */
export function SessionAccount({ hasSessionCookie }: { hasSessionCookie: boolean }) {
  const path = usePathname();
  const [state, setState] = useState<'checking' | 'guest' | SignedIn>(
    hasSessionCookie ? 'checking' : 'guest',
  );
  useEffect(() => {
    if (!hasSessionCookie) return;
    const controller = new AbortController();
    fetch('/api/v1/session', { cache: 'no-store', signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then(
        (s: {
          signedIn: boolean;
          email?: string | null;
          schools?: SpaceSource['schools'];
          staff?: boolean;
        }) =>
          setState(
            s.signedIn
              ? { email: s.email ?? null, schools: s.schools ?? [], staff: Boolean(s.staff) }
              : 'guest',
          ),
      )
      .catch(() => {
        if (!controller.signal.aborted) setState('guest');
      });
    return () => controller.abort();
  }, [hasSessionCookie, path]);

  // No cookie is authoritative (e.g. just after sign-out), whatever the last fetch said.
  const shown = hasSessionCookie ? state : 'guest';
  if (shown === 'checking')
    return (
      <span className="inline-flex min-h-11 w-[104px] items-center" aria-busy="true">
        <span className="skeleton h-8 w-full" />
        <span className="sr-only">Checking your session</span>
      </span>
    );
  if (shown === 'guest') return <SignInLink />;
  return <AccountMenu account={shown} />;
}

export function SignInLink() {
  const path = usePathname();
  const next = path && !AUTH_PAGES.includes(path) && path !== '/' ? `?next=${encodeURIComponent(path)}` : '';
  return (
    <Link
      href={`/sign-in${next}`}
      className="inline-flex min-h-11 items-center gap-2 rounded-[12px] border border-line bg-field px-3.5 text-[13px] font-extrabold whitespace-nowrap hover:bg-soft"
    >
      <Icon name="user" /> Sign in
    </Link>
  );
}

function Initial({ email }: { email: string | null }) {
  return (
    <span
      aria-hidden
      className="grid size-8 shrink-0 place-items-center rounded-full bg-teal text-sm font-black text-white uppercase"
    >
      {email?.[0] ?? '·'}
    </span>
  );
}

/** Signed-in account dropdown: spaces the server reported, security, and sign out. */
export function AccountMenu({ account, current }: { account: SignedIn; current?: string }) {
  const spaces = spacesFor(account);
  return (
    <Dropdown
      label="Your account menu"
      button={
        <>
          <Initial email={account.email} />
          <span className="hidden sm:inline">Account</span>
        </>
      }
    >
      <div className="px-3 pt-2 pb-3">
        <p className="text-xs text-muted">Signed in as</p>
        <p className="truncate text-sm font-bold" title={account.email ?? undefined}>
          {account.email ?? 'your account'}
        </p>
      </div>
      <ul className="grid gap-0.5 border-t border-line pt-2">
        <MenuLink href="/account" icon="home" label="Account home" active={current === 'account'} />
      </ul>
      <MenuHeading>Your spaces</MenuHeading>
      <SpaceLinks spaces={spaces} current={current} />
      <ul className="mt-2 grid gap-0.5 border-t border-line pt-2">
        <MenuLink href="/security" icon="lock" label="Sign-in and security" />
        <li>
          <SignOutRow />
        </li>
      </ul>
    </Dropdown>
  );
}

export function SpaceLinks({ spaces, current }: { spaces: Space[]; current?: string }) {
  return (
    <ul className="grid gap-0.5">
      {spaces.map((s) => (
        <MenuLink
          key={s.key}
          href={s.href}
          icon={s.icon}
          label={s.label}
          detail={s.detail}
          active={current === s.key}
        />
      ))}
    </ul>
  );
}

function MenuLink({
  href,
  icon,
  label,
  detail,
  active,
}: {
  href: string;
  icon: Space['icon'];
  label: string;
  detail?: string;
  active?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-1.5 text-sm hover:bg-soft aria-[current=page]:bg-soft"
      >
        <Icon name={icon} className="size-4 text-teal-dark" />
        <span className="min-w-0">
          <span className="block truncate font-bold">{label}</span>
          {detail && <span className="block truncate text-xs text-muted">{detail}</span>}
        </span>
        {active && <Icon name="check" className="ml-auto size-4 text-teal-dark" />}
      </Link>
    </li>
  );
}

function SignOutRow() {
  const router = useRouter();
  const { run, busy, failure } = useAction();
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          const done = await run(() => callApi('auth', { body: { action: 'sign_out' } }));
          if (done) {
            router.replace('/');
            router.refresh();
          }
        }}
        className="flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-sm font-bold hover:bg-soft disabled:opacity-60"
      >
        <Icon name="logout" className="size-4 text-teal-dark" />
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {failure && (
        <p role="alert" className="px-3 pb-2 text-xs font-bold text-stop-ink">
          {failure.message}
        </p>
      )}
    </>
  );
}
