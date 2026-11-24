import 'server-only';
import { isStaff, type StaffRole } from '@/domain/account';
import { requireAccount } from './account';

/**
 * Staff area access. Returns whether the person holds the role and whether this session is aal2.
 * Pages show a step-up prompt instead of data when aal2 is missing; the database refuses actions anyway.
 */
export async function requireStaff(returnTo: string, role?: StaffRole | 'catalogue_reviewer') {
  const ctx = await requireAccount(returnTo);
  const a = ctx.account;
  const hasRole =
    role === undefined
      ? isStaff(a)
      : role === 'catalogue_reviewer'
        ? a.reviewerInstitutions.length > 0
        : a.staffRoles.includes(role);
  return { ...ctx, hasRole, stepUp: a.aal !== 'aal2' };
}
