import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { serverEnv, supabasePublicKey } from '../env';
import type { Database } from './database.types';

let client: SupabaseClient<Database> | null = null;

/**
 * Anonymous, session-less client for published catalogue reads. Row-level security limits it to published
 * rows of this database's environment. It never carries a user session or a privileged key.
 */
export function publicDb(): SupabaseClient<Database> {
  if (client) return client;
  const env = serverEnv();
  client = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, supabasePublicKey(env), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(5000) }),
    },
  });
  return client;
}
