// Shared browser-journey fixtures: fictional accounts created through the real sign-up page, roles granted
// directly in the local synthetic database (loopback only, as a trusted administrator would), and MFA through
// the real /security page. No passwords or authenticator secrets are logged or written to reports.
import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { createHmac, randomBytes } from 'node:crypto';

export const BASE = 'http://127.0.0.1:3102';
export const ORIGIN = { Origin: BASE };

export function database() {
  const url = process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
  if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname))
    throw Error('Browser fixtures require a loopback database.');
  return new pg.Pool({ connectionString: url, max: 3 });
}

export async function assertSynthetic(db: pg.Pool) {
  expect((await db.query('select environment from scour_private.settings')).rows[0].environment).toBe(
    'synthetic',
  );
}

/** RFC 6238 code for a base32 secret, computed locally for the fictional test authenticator. */
export function totp(secret: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.replace(/=+$/, '')) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1]! & 15;
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
}

export interface Person {
  context: BrowserContext;
  page: Page;
  id: string;
  email: string;
  password: string;
}

/** Signs a new fictional person up through /sign-up (local confirmations are off) and returns their id. */
export async function signUp(browser: Browser, label: string, next = '/account'): Promise<Person> {
  const context = await browser.newContext({ baseURL: BASE });
  const page = await context.newPage();
  const email = `scour-${label}-${randomBytes(6).toString('hex')}@example.invalid`;
  const password = randomBytes(18).toString('hex');
  await page.goto(`/sign-up?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  // Wait for the real destination; the sign-up URL itself contains the next path.
  await page.waitForURL((u) => u.pathname + u.search === next || u.pathname === next);
  const data = await (await page.request.get('/api/v1/auth')).json();
  expect(data.signedIn).toBe(true);
  return { context, page, id: data.userId, email, password };
}

/** Enrolls and verifies a TOTP factor through the real security page, raising the session to aal2. */
export async function verifyMfa(page: Page) {
  await page.goto('/security');
  await page.getByRole('button', { name: 'Set up authenticator' }).click();
  const secret = await page.locator('code').innerText();
  await page.getByLabel('Current six-digit code').fill(totp(secret));
  await page.getByRole('button', { name: 'Verify authenticator' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Two-factor authentication verified' }),
  ).toBeVisible();
}

export async function grantMembership(db: pg.Pool, user: string, institution: string, permissions: string[]) {
  const approver = (
    await db.query("select id from auth.users where email='fixture-reviewer@example.invalid'")
  ).rows[0]?.id;
  await db.query(
    'insert into public.school_memberships(user_id,institution_id,approved_by,permissions) values($1,$2,$3,$4) on conflict (user_id,institution_id) do update set permissions=excluded.permissions,revoked_at=null',
    [user, institution, approver ?? user, permissions],
  );
}

export async function grantStaff(
  db: pg.Pool,
  user: string,
  role: 'referral_reviewer' | 'finance' | 'vacancy_moderator',
) {
  await db.query('insert into scour_private.staff_roles(user_id,role) values($1,$2) on conflict do nothing', [
    user,
    role,
  ]);
}

/** Removes authority granted during a journey. History rows are append-only and remain (synthetic). */
export async function revokeAll(db: pg.Pool, users: (string | undefined)[]) {
  const ids = users.filter(Boolean);
  await db.query(
    'update public.school_memberships set revoked_at=now() where user_id=any($1) and revoked_at is null',
    [ids],
  );
  await db.query(
    'update scour_private.staff_roles set revoked_at=now() where user_id=any($1) and revoked_at is null',
    [ids],
  );
}

export async function school(db: pg.Pool, slug: string) {
  return (
    await db.query(
      `select i.id institution, i.name, i.slug, o.id offering, o.programme_name programme, p.id period, p.label intake
       from public.institutions i join public.offerings o on o.institution_id=i.id join public.offering_periods p on p.offering_id=o.id
       where i.slug=$1 and p.ends_on>=current_date order by p.starts_on limit 1`,
      [slug],
    )
  ).rows[0] as {
    institution: string;
    name: string;
    slug: string;
    offering: string;
    programme: string;
    period: string;
    intake: string;
  };
}
