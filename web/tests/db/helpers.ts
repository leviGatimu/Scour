// Database test helpers. Connect as the real Supabase roles (anon/authenticated) by switching role inside a
// transaction, so row-level security is exercised exactly as PostgREST would apply it. Every test rolls back.
import pg from 'pg';

const url = process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

export const pool = new pg.Pool({ connectionString: url, max: 4 });

export type Role = 'anon' | 'authenticated';

/** Runs fn inside a transaction as `role` (optionally with JWT claims), then rolls back. */
export async function asRole<T>(
  role: Role,
  fn: (c: pg.PoolClient) => Promise<T>,
  claims: Record<string, unknown> = {},
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query(`select set_config('request.jwt.claims', $1, true)`, [
      JSON.stringify({ role, ...claims }),
    ]);
    await client.query(`set local role ${role}`);
    return await fn(client);
  } finally {
    await client.query('rollback').catch(() => undefined);
    client.release();
  }
}

/** Runs fn as the database owner inside a transaction that always rolls back. */
export async function asOwner<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    return await fn(client);
  } finally {
    await client.query('rollback').catch(() => undefined);
    client.release();
  }
}

/** Expects the promise to fail with a Postgres error whose code is one of `codes`. */
export async function expectPgError(p: Promise<unknown>, codes: string[]): Promise<string> {
  try {
    await p;
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (codes.includes(code)) return code;
    throw new Error(`Expected Postgres error ${codes.join('/')}, got ${code}: ${(e as Error).message}`);
  }
  throw new Error(`Expected Postgres error ${codes.join('/')}, but the statement succeeded`);
}
