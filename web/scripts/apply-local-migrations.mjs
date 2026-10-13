import fs from 'node:fs/promises';
import pg from 'pg';
const url = new URL(
  process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
);
if (!['localhost', '127.0.0.1'].includes(url.hostname))
  throw new Error('This script applies migrations to a local synthetic database only.');
const c = new pg.Client({ connectionString: url.href, connectionTimeoutMillis: 5000 });
await c.connect();
try {
  const env = (await c.query('select environment from scour_private.settings')).rows[0]?.environment;
  if (env !== 'synthetic') throw new Error('Synthetic database required.');
  const applied = new Set(
    (await c.query('select version from supabase_migrations.schema_migrations')).rows.map((r) => r.version),
  );
  for (const file of (await fs.readdir('supabase/migrations')).filter((f) => f.endsWith('.sql')).sort()) {
    const version = file.split('_')[0];
    if (applied.has(version)) continue;
    await c.query('begin');
    try {
      await c.query(await fs.readFile('supabase/migrations/' + file, 'utf8'));
      await c.query(
        'insert into supabase_migrations.schema_migrations(version,name,statements) values($1,$2,$3)',
        [version, file.slice(15, -4), []],
      );
      await c.query('commit');
      console.log('Applied ' + file);
    } catch (e) {
      await c.query('rollback');
      throw e;
    }
  }
} finally {
  await c.end();
}
