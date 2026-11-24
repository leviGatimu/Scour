import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { accountSchema, type Account } from '@/domain/account';
import { sessionDb } from './client';

/**
 * The verified signed-in person and what the database says they may do. Cached per request only.
 * Identity comes from Auth (getUser); capabilities come from memberships and staff roles, never metadata.
 */
export const currentAccount = cache(async () => {
  const db = await sessionDb();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return { db, user: null, account: null } as const;
  const res = await db.rpc('my_account');
  if (res.error) throw new Error('account_unavailable');
  const account: Account = accountSchema.parse(res.data);
  return { db, user: data.user, account } as const;
});

/** For private pages: send signed-out visitors to sign-in and bring them back to this page afterwards. */
export async function requireAccount(returnTo: string) {
  const ctx = await currentAccount();
  if (!ctx.user || !ctx.account) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return { db: ctx.db, user: ctx.user, account: ctx.account };
}
