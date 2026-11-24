import 'server-only';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/server/db/database.types';
import type { ReferralDetail } from '@/domain/referrals';

/** Loads a referral for this viewer. Unknown, unauthorised and malformed ids all look like "not found". */
export async function loadReferral(db: SupabaseClient<Database>, rawId: string): Promise<ReferralDetail> {
  const id = z.uuid().safeParse(rawId);
  if (!id.success) notFound();
  const { data, error } = await db.rpc('referral_detail', { p_referral: id.data });
  if (error?.code === '42501' || (!error && !data)) notFound();
  if (error) throw new Error('referral_unavailable');
  return data as unknown as ReferralDetail;
}
