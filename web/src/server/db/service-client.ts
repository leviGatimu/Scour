import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { serverEnv } from '../env';

let client: SupabaseClient<Database> | null = null;

/**
 * Privileged client for exactly two jobs: recording document scan results and signing short-lived private
 * file links after the caller's own authorisation succeeded under their session. It never decides who may
 * act, and it is never used for ordinary reads or writes. Returns null when no secret key is configured.
 */
export function serviceDb(): SupabaseClient<Database> | null {
  const env = serverEnv();
  if (!env.SUPABASE_SECRET_KEY) return null;
  if (!client)
    client = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10000) }),
      },
    });
  return client;
}
