// Explicit local fixture provisioning for demonstrations, never a production administration endpoint.
// Grants a Scour staff role, or a school membership with named permissions, to a fictional local account.
//   node scripts/provision-local-staff.mjs role <user-uuid> referral_reviewer|finance|vacancy_moderator
//   node scripts/provision-local-staff.mjs member <user-uuid> <institution-uuid> admissions,hiring,billing,profile
import pg from 'pg';

const [kind, user, a, b] = process.argv.slice(2);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const ROLES = ['referral_reviewer', 'finance', 'vacancy_moderator'];
const PERMISSIONS = ['profile', 'admissions', 'hiring', 'billing'];
const usage = 'See the usage lines at the top of scripts/provision-local-staff.mjs.';
if (!uuid.test(user ?? '')) throw Error(usage);
if (kind === 'role' && !ROLES.includes(a)) throw Error(usage);
const permissions = kind === 'member' ? (b ?? '').split(',').filter(Boolean) : [];
if (kind === 'member' && (!uuid.test(a ?? '') || !permissions.length || permissions.some((p) => !PERMISSIONS.includes(p))))
  throw Error(usage);
if (!['role', 'member'].includes(kind)) throw Error(usage);

const url = new URL(process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres');
if (!['127.0.0.1', 'localhost'].includes(url.hostname)) throw Error('Loopback database required.');
const db = new pg.Client({ connectionString: url.href });
await db.connect();
try {
  if ((await db.query('select environment from scour_private.settings')).rows[0].environment !== 'synthetic')
    throw Error('Synthetic environment required.');
  if (!(await db.query("select 1 from auth.users where id=$1 and email like '%@example.invalid'", [user])).rowCount)
    throw Error('Use a fictional @example.invalid managed account.');
  if (kind === 'role') {
    await db.query(
      'insert into scour_private.staff_roles(user_id,role) values($1,$2) on conflict(user_id,role) do update set revoked_at=null',
      [user, a],
    );
    console.log(`Local ${a} role provisioned. Authenticator verification is still required for every decision.`);
  } else {
    const approver = (await db.query("select id from auth.users where email='fixture-reviewer@example.invalid'")).rows[0]?.id;
    if (!approver) throw Error('Load supabase/seed/synthetic-modules.sql first (fixture approver missing).');
    await db.query(
      'insert into public.school_memberships(user_id,institution_id,approved_by,permissions) values($1,$2,$3,$4) on conflict(user_id,institution_id) do update set permissions=excluded.permissions,revoked_at=null',
      [user, a, approver, permissions],
    );
    console.log(`Local school membership provisioned with: ${permissions.join(', ')}.`);
  }
} finally {
  await db.end();
}
