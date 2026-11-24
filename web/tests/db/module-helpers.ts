// Shared fixtures for referral, commission and recruitment database tests. Each fixture runs in one transaction
// that always rolls back. Actors switch by changing JWT claims and the database role, exactly as PostgREST would.
import { expect } from 'vitest';
import pg from 'pg';

export const pool = new pg.Pool({
  connectionString:
    process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
  connectionTimeoutMillis: 5000,
  max: 6,
});

export const PEOPLE = [
  'family',
  'otherFamily',
  'admissions',
  'otherSchool',
  'reviewer',
  'secondReviewer',
  'finance',
  'secondFinance',
  'teacher',
  'otherTeacher',
  'hiring',
  'moderator',
  'catalogueReviewer',
] as const;
export type Person = (typeof PEOPLE)[number];

export interface World {
  c: pg.PoolClient;
  id: Record<Person, string>;
  school: { institution: string; campus: string; offering: string; period: string };
  otherSchool: { institution: string; campus: string; offering: string; period: string };
  as: (who: Person | null, aal?: 'aal1' | 'aal2') => Promise<void>;
  owner: () => Promise<void>;
  one: <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T>;
}

const SCHOOL_SQL = `select i.id institution, o.campus_id campus, o.id offering, p.id period
  from public.institutions i join public.offerings o on o.institution_id=i.id join public.offering_periods p on p.offering_id=o.id
  where i.slug=$1 and p.ends_on>=current_date order by p.starts_on limit 1`;

/** Creates people, school memberships and staff roles. Callers use `w.as(...)` to act. */
export async function seedWorld(
  c: pg.PoolClient,
  schoolSlug = 'amahoro-learning-academy',
): Promise<Omit<World, 'c'>> {
  expect((await c.query('select environment from scour_private.settings')).rows[0].environment).toBe(
    'synthetic',
  );
  const id = Object.fromEntries(PEOPLE.map((p) => [p, crypto.randomUUID()])) as Record<Person, string>;
  for (const p of PEOPLE)
    await c.query(
      `insert into auth.users(id,email,email_confirmed_at,aud,role) values($1,$2,now(),'authenticated','authenticated')`,
      [id[p], `${p}-${id[p].slice(0, 8)}@example.invalid`],
    );
  const school = (await c.query(SCHOOL_SQL, [schoolSlug])).rows[0];
  const otherSchool = (await c.query(SCHOOL_SQL, ['umucyo-community-school'])).rows[0];
  const member = (user: string, s: { institution: string }, perms: string[]) =>
    c.query(
      'insert into public.school_memberships(user_id,institution_id,campus_id,approved_by,permissions) values($1,$2,null,$3,$4)',
      [user, s.institution, id.catalogueReviewer, perms],
    );
  await member(id.admissions, school, ['admissions', 'billing']);
  await member(id.hiring, school, ['hiring']);
  await member(id.otherSchool, otherSchool, ['admissions', 'billing', 'hiring']);
  const staff = (user: string, role: string) =>
    c.query('insert into scour_private.staff_roles(user_id,role) values($1,$2)', [user, role]);
  await staff(id.reviewer, 'referral_reviewer');
  await staff(id.secondReviewer, 'referral_reviewer');
  await staff(id.finance, 'finance');
  await staff(id.secondFinance, 'finance');
  await staff(id.moderator, 'vacancy_moderator');
  await c.query('insert into scour_private.reviewer_assignments(user_id,institution_id) values($1,$2)', [
    id.catalogueReviewer,
    school.institution,
  ]);
  return {
    id,
    school,
    otherSchool,
    as: async (who, aal = 'aal1') => {
      await c.query('reset role');
      await c.query("select set_config('request.jwt.claims',$1,true)", [
        JSON.stringify(who ? { sub: id[who], role: 'authenticated', aal } : { role: 'anon' }),
      ]);
      await c.query(`set local role ${who ? 'authenticated' : 'anon'}`);
    },
    owner: async () => {
      await c.query('reset role');
    },
    one: async (sql, params = []) => (await c.query(sql, params)).rows[0],
  };
}

export async function world(fn: (w: World) => Promise<void>) {
  const c = await pool.connect();
  await c.query('begin');
  try {
    const w = await seedWorld(c);
    await fn({ ...w, c });
  } finally {
    await c.query('rollback').catch(() => undefined);
    c.release();
  }
}

/** Expects a statement to fail with one of the given SQLSTATE codes. */
export async function rejects(
  c: pg.PoolClient,
  run: () => Promise<unknown>,
  codes: string[],
): Promise<string> {
  await c.query('savepoint expect_failure');
  try {
    await run();
  } catch (e) {
    await c.query('rollback to savepoint expect_failure');
    const code = (e as { code?: string }).code ?? '';
    if (codes.includes(code)) return code;
    throw new Error(`Expected ${codes.join('/')}, got ${code}: ${(e as Error).message}`);
  }
  throw new Error(`Expected ${codes.join('/')}, but the statement succeeded`);
}

export const FIXED_TERMS = {
  validFrom: '2026-01-01',
  validTo: null,
  attributionWindowDays: 180,
  acknowledgmentDays: 14,
  feeBasis: 'fixed',
  fixedFeeMinor: '50000',
  currency: 'RWF',
  rounding: 'half_up',
  qualifyingRule: 'Learner enrols and starts in the agreed intake (fictional).',
  cancellationRule: 'No commission if the learner withdraws within 30 days (fictional).',
  signedReference: 'SYNTHETIC-SIGNED-0001',
};

/** Drafts (as reviewer) and activates (as second reviewer) an agreement covering the school's offering/intake. */
export async function activeAgreement(w: World, terms: Record<string, unknown> = FIXED_TERMS) {
  await w.as('reviewer', 'aal2');
  const ref = 'SYN-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  const v = (
    await w.c.query('select public.save_agreement_draft(null,$1,$2,$3,$4) v', [
      w.school.institution,
      ref,
      terms,
      JSON.stringify([{ offeringId: w.school.offering, periodId: w.school.period }]),
    ])
  ).rows[0].v as string;
  await w.as('secondReviewer', 'aal2');
  await w.c.query('select public.activate_agreement_version($1,$2)', [
    v,
    'Synthetic terms reviewed for test.',
  ]);
  return v;
}

export async function learner(w: World, who: Person = 'family', name = 'Aline') {
  await w.as(who);
  return (await w.c.query("select public.save_family_learner(null,$1,'secondary') id", [name])).rows[0]
    .id as string;
}

export const REQUIRED_FIELDS = [
  'contact_name',
  'contact_email',
  'learner_given_name',
  'learner_level',
  'offering',
  'intake',
];

export async function introduce(
  w: World,
  learnerId: string,
  opts: { key?: string; who?: Person; school?: World['school']; phone?: string | null } = {},
) {
  await w.as(opts.who ?? 'family');
  const s = opts.school ?? w.school;
  const phone = opts.phone ?? null;
  return (
    await w.c.query('select public.create_referral($1,$2,$3,$4,$5,$6,$7,$8,$9,true,true,$10) r', [
      opts.key ?? crypto.randomUUID(),
      learnerId,
      s.offering,
      s.period,
      'Fictional Parent',
      phone,
      'email',
      null,
      phone ? [...REQUIRED_FIELDS, 'contact_phone'] : REQUIRED_FIELDS,
      'referral-sharing-2026-10-13',
    ])
  ).rows[0].r as {
    id: string;
    passCode?: string;
    version: number;
    replayed: boolean;
    commissionable: boolean;
  };
}

export async function version(w: World, referral: string) {
  await w.owner();
  return (await w.c.query('select version from public.referrals where id=$1', [referral])).rows[0]
    .version as number;
}
