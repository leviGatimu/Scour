import 'server-only';
import { cookies } from 'next/headers';

/**
 * Whether the request carries a Supabase session cookie. No cookie means certainly signed out; a cookie means
 * "maybe signed in" (it can be expired), which the client confirms against /api/v1/session. This is a display
 * hint for the header only and never used for authorisation.
 */
export async function hasSessionCookie(): Promise<boolean> {
  const store = await cookies();
  return store.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token'));
}
