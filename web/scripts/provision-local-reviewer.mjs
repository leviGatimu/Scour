// Explicit local fixture provisioning, never a production administration endpoint.
import pg from 'pg';
const [user, institution] = process.argv.slice(2);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
if (!uuid.test(user ?? '') || !uuid.test(institution ?? ''))
  throw Error('Usage: node scripts/provision-local-reviewer.mjs <fictional-user-uuid> <institution-uuid>');
const url = new URL(
  process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
);
if (!['127.0.0.1', 'localhost'].includes(url.hostname)) throw Error('Loopback database required.');
const db = new pg.Client({ connectionString: url.href });
await db.connect();
try {
  if ((await db.query('select environment from scour_private.settings')).rows[0].environment !== 'synthetic')
    throw Error('Synthetic environment required.');
  if (
    !(await db.query("select 1 from auth.users where id=$1 and email like '%@example.invalid'", [user]))
      .rowCount
  )
    throw Error('Use a fictional @example.invalid managed account.');
  await db.query(
    'insert into scour_private.reviewer_assignments(user_id,institution_id) values($1,$2) on conflict(user_id,institution_id) do update set revoked_at=null',
    [user, institution],
  );
  console.log('Scoped local reviewer fixture provisioned. Authenticator verification is still required.');
} finally {
  await db.end();
}
