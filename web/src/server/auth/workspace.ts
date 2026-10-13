import 'server-only';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../db/database.types';
import {
  claimRowSchema,
  proposalRowSchema,
  membershipRowSchema,
  reviewedEvidenceSchema,
} from '@/domain/operator';
import { checkDb } from './actor';
export async function loadWorkspace(db: SupabaseClient<Database>, userId: string) {
  const [claims, proposals, memberships, evidence] = await Promise.all([
    db.from('school_claims').select('*').order('created_at', { ascending: false }).limit(101),
    db.from('school_proposals').select('*').order('updated_at', { ascending: false }).limit(101),
    db.from('school_memberships').select('*').limit(101),
    db.rpc('operator_reviewed_evidence'),
  ]);
  for (const r of [claims, proposals, memberships, evidence]) checkDb(r.error);
  return {
    userId,
    claims: z
      .array(claimRowSchema)
      .parse(claims.data ?? [])
      .slice(0, 100),
    proposals: z
      .array(proposalRowSchema)
      .parse(proposals.data ?? [])
      .slice(0, 100),
    memberships: z
      .array(membershipRowSchema)
      .parse(memberships.data ?? [])
      .slice(0, 100),
    evidence: z
      .array(reviewedEvidenceSchema)
      .parse(evidence.data ?? [])
      .slice(0, 500),
    truncated:
      [claims, proposals, memberships].some((r) => (r.data?.length ?? 0) > 100) ||
      (evidence.data?.length ?? 0) > 500,
  };
}
