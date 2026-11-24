import type { Metadata } from 'next';
import { AppHeader } from '@/components/layout/app-shell';
import { isStaff } from '@/domain/account';
import { currentAccount } from '@/server/auth/account';

export const metadata: Metadata = { robots: { index: false } };
export const dynamic = 'force-dynamic';

/**
 * Private app shell. The header reflects the verified session; each page still calls requireAccount (or a
 * scoped variant) so signed-out visitors are sent to sign in with the right return path.
 */
export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const ctx = await currentAccount().catch(() => null);
  const account =
    ctx?.user && ctx.account
      ? {
          email: ctx.user.email ?? null,
          schools: ctx.account.memberships.map((m) => ({ id: m.institutionId, name: m.institutionName })),
          staff: isStaff(ctx.account),
        }
      : null;
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <AppHeader account={account} />
      {children}
    </div>
  );
}
