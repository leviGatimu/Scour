import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { serverEnv, supabasePublicKey } from '../env';
import type { Database } from '../db/database.types';
export async function sessionDb() {
  const store = await cookies();
  const env = serverEnv();
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, supabasePublicKey(env), {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: env.SCOUR_ENVIRONMENT === 'production' },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          for (const { name, value, options } of values) store.set(name, value, options);
        } catch {
          /* Server Components read cookies; route handlers refresh them. */
        }
      },
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }),
    },
  });
}
