// Fresh application-schema rehearsal in a temporary database on the existing synthetic local PostgreSQL server.
// This does not replace a clean Supabase/Docker reset or an infrastructure backup-restore drill.
import fs from 'node:fs/promises';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
const url = new URL(
  process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
);
if (!['localhost', '127.0.0.1'].includes(url.hostname))
  throw Error('Rehearsal requires loopback PostgreSQL.');
const owner = new pg.Client({ connectionString: url.href });
await owner.connect();
let created = false;
const name = 'scour_rehearsal_' + randomBytes(8).toString('hex');
let test;
try {
  if (
    (await owner.query('select environment from scour_private.settings')).rows[0].environment !== 'synthetic'
  )
    throw Error('Only a synthetic local environment may create rehearsal fixtures.');
  const auth = (
    await owner.query(
      "select pg_get_functiondef(p.oid) definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.proname in ('uid','jwt')",
    )
  ).rows;
  if (auth.length !== 2) throw Error('Expected Supabase Auth helper definitions.');
  await owner.query('create database "' + name + '"');
  created = true;
  url.pathname = '/' + name;
  test = new pg.Client({ connectionString: url.href });
  await test.connect();
  await test.query(
    'create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,aud text,role text);grant usage on schema auth to anon,authenticated;create schema if not exists extensions;create extension if not exists pgcrypto schema extensions;',
  );
  for (const a of auth) await test.query(a.definition);
  // Auth service ownership is outside application migrations. Only FK target columns, pgcrypto in the Supabase
  // `extensions` schema and actual cluster helpers are supplied here. Storage is absent, so the bucket step is skipped.
  const files = (await fs.readdir('supabase/migrations')).filter((f) => /^\d+_.*\.sql$/.test(f)).sort();
  for (const file of files) {
    await test.query('begin');
    try {
      await test.query(await fs.readFile('supabase/migrations/' + file, 'utf8'));
      await test.query('commit');
    } catch (e) {
      await test.query('rollback');
      throw new Error(file + ' failed: ' + e.message);
    }
  }
  await test.query(await fs.readFile('supabase/seed/synthetic.sql', 'utf8'));
  await test.query(await fs.readFile('supabase/seed/synthetic-modules.sql', 'utf8'));
  const counts = (
    await test.query(
      "select (select count(*) from public.institutions) institutions,(select count(*) from public.offerings where status='published') offerings",
    )
  ).rows[0];
  console.log(JSON.stringify({ fixtureCounts: counts }));
  if (counts.institutions !== '62') throw Error('Unexpected institution fixture count.');
  await test.query('set role anon');
  const publicCount = (await test.query('select count(*) from public.catalogue_offerings(p_limit=>500)'))
    .rows[0].count;
  await test.query('reset role');
  if (publicCount !== '63') throw Error('Unexpected publicly visible offering count.');
  console.log(
    JSON.stringify({
      status: 'passed',
      migrationCount: files.length,
      counts,
      anonymousOfferings: publicCount,
      scope: 'Fresh application migrations and seed; Auth helper/FK bootstrap, not full Supabase reset.',
    }),
  );
} finally {
  if (test) await test.end();
  if (created) {
    if (!/^scour_rehearsal_[a-f0-9]{16}$/.test(name)) throw Error('Unexpected temporary database name.');
    await owner.query('drop database "' + name + '"');
  }
  await owner.end();
}
