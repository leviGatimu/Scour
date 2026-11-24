import { z } from 'zod';

export const PERMISSIONS = ['profile', 'admissions', 'hiring', 'billing'] as const;
export type Permission = (typeof PERMISSIONS)[number];
export const STAFF_ROLES = ['referral_reviewer', 'finance', 'vacancy_moderator'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const accountSchema = z.object({
  userId: z.uuid(),
  aal: z.string(),
  emailConfirmed: z.boolean(),
  memberships: z.array(
    z.object({
      institutionId: z.uuid(),
      institutionName: z.string(),
      institutionSlug: z.string(),
      campusId: z.uuid().nullable(),
      permissions: z.array(z.enum(PERMISSIONS)),
    }),
  ),
  staffRoles: z.array(z.enum(STAFF_ROLES)),
  reviewerInstitutions: z.array(z.uuid()),
});
export type Account = z.infer<typeof accountSchema>;

export const PERMISSION_LABEL: Record<Permission, string> = {
  profile: 'School profile',
  admissions: 'Admissions enquiries',
  hiring: 'Teacher hiring',
  billing: 'Billing',
};
export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  referral_reviewer: 'Referral and commission review',
  finance: 'Finance',
  vacancy_moderator: 'Vacancy moderation',
};

/** Whether the account may open the staff area at all. Each action still checks its own role and aal2. */
export function isStaff(a: Account): boolean {
  return a.staffRoles.length > 0 || a.reviewerInstitutions.length > 0;
}

export function membershipFor(a: Account, institutionId: string) {
  return a.memberships.find((m) => m.institutionId === institutionId) ?? null;
}
