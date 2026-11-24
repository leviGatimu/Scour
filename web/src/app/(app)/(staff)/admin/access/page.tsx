import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { AccessManager, type AccessRow } from '@/components/workspace/access-manager';
import { EmptyState } from '@/components/ui/data';
import { requireStaff } from '@/server/auth/staff';
import { publicDb } from '@/server/db/public-client';
import { checkRpc } from '@/server/api/action';

/**
 * Catalogue reviewers manage what approved members of their assigned schools may do. Reads run under the
 * reviewer's own session, so row-level security limits them to assigned schools (and requires aal2).
 */
export default async function AccessPage() {
  const { db, user, hasRole, stepUp, account } = await requireStaff('/admin/access', 'catalogue_reviewer');
  if (!hasRole)
    return (
      <PermissionNeeded
        task="school access"
        who="Only catalogue reviewers assigned to a school can manage its access."
      />
    );
  if (stepUp)
    return (
      <>
        <TaskHeading title="School access" />
        <StepUpNeeded returnTo="/admin/access" />
      </>
    );
  const [members, claims, schools] = await Promise.all([
    db
      .from('school_memberships')
      .select('user_id,institution_id,campus_id,permissions,approved_at,revoked_at')
      .limit(500),
    db
      .from('school_claims')
      .select('applicant_id,institution_id,role_description,status')
      .eq('status', 'approved')
      .limit(500),
    publicDb().from('institutions').select('id,name').in('id', account.reviewerInstitutions),
  ]);
  checkRpc(members.error);
  checkRpc(claims.error);
  const names = new Map((schools.data ?? []).map((s) => [s.id, s.name]));
  const rows: AccessRow[] = (members.data ?? [])
    .filter((m) => account.reviewerInstitutions.includes(m.institution_id))
    .map((m) => ({
      userId: m.user_id,
      institutionId: m.institution_id,
      institutionName: names.get(m.institution_id) ?? 'Assigned school',
      campusLimited: Boolean(m.campus_id),
      permissions: (m.permissions ?? []) as AccessRow['permissions'],
      approvedAt: m.approved_at,
      revokedAt: m.revoked_at,
      role:
        (claims.data ?? []).find((c) => c.applicant_id === m.user_id && c.institution_id === m.institution_id)
          ?.role_description ?? null,
      isYou: m.user_id === user.id,
    }));
  return (
    <>
      <TaskHeading
        title="School access"
        description="Set what each approved member may do. Profile editing, admissions, hiring and billing are separate; every change needs a reason and is audited. You cannot change your own access."
      />
      {rows.length === 0 ? (
        <EmptyState title="No approved members yet">
          Members appear here after you approve their claim in Claims and publication.
        </EmptyState>
      ) : (
        <AccessManager rows={rows} />
      )}
    </>
  );
}
