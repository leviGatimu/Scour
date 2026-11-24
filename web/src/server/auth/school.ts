import 'server-only';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { membershipFor, type Permission } from '@/domain/account';
import { requireAccount } from './account';

/**
 * Resolves a school workspace route. The route id is untrusted: without an active membership the page is
 * "not found" (no hint that the school or its records exist). Database functions re-check every action.
 */
export async function requireSchool(rawId: string, need?: Permission) {
  const id = z.uuid().safeParse(rawId);
  if (!id.success) notFound();
  const ctx = await requireAccount(`/school/${id.data}`);
  const membership = membershipFor(ctx.account, id.data);
  if (!membership) notFound();
  const allowed = need ? membership.permissions.includes(need) : true;
  return { ...ctx, institutionId: id.data, membership, allowed };
}
