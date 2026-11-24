// UC10 / T-FR17–T-FR21, T-FR24 in the browser: consented introduction, school acknowledgment and report,
// family confirmation and independent review, plus adversarial access. Uses fictional accounts only; the
// committed referral history is synthetic and stays (append-only); granted roles are revoked afterwards.
import { test, expect } from '@playwright/test';
import {
  ORIGIN,
  assertSynthetic,
  database,
  grantMembership,
  grantStaff,
  revokeAll,
  school,
  signUp,
  verifyMfa,
} from './helpers';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15000 });

test('UC10: introduction → acknowledgment → enrolment report → family confirmation → review', async ({
  browser,
}, info) => {
  test.skip(
    info.project.name !== 'desktop',
    'One isolated referral journey; layouts are checked separately.',
  );
  test.setTimeout(180000);
  const db = database();
  const people: (string | undefined)[] = [];
  try {
    await assertSynthetic(db);
    const h = await school(db, 'horizon-international-demo');

    // Family: intended-route sign-up lands back on the introduce form.
    const family = await signUp(browser, 'family', `/schools/${h.slug}/introduce`);
    people.push(family.id);
    const f = family.page;
    await expect(f.getByRole('heading', { name: `Contact ${h.name} through Scour` })).toBeVisible();
    await expect(f.getByText('Partner school disclosure')).toBeVisible();
    await f.getByLabel("Learner's first name").fill('Aline');
    await f.getByRole('button', { name: 'Save learner' }).click();
    await f.getByLabel('Your name').fill('Fictional Parent');
    await f.getByLabel('I am an adult and I am allowed to make this enquiry.').check();
    await f.getByLabel(/I am the learner's parent or guardian/).check();
    await f.getByRole('button', { name: `Send introduction to ${h.name}` }).click();
    await expect(f.getByText('Introduction registered')).toBeVisible();
    const code = (await f.locator('p.select-all').innerText()).trim();
    expect(code).toMatch(/^SCR-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    await f.getByRole('link', { name: 'Open your introduction' }).click();
    await expect(f).toHaveURL(/\/referrals\/[0-9a-f-]{36}$/);
    const referralId = f.url().split('/').pop()!;
    await f.reload();
    await expect(f.getByRole('heading', { name: `Introduction to ${h.name}` })).toBeVisible();
    await expect(f.getByText('Waiting for the school').first()).toBeVisible();

    // School admissions: pass lookup (wrong and right), acknowledge, progress, report.
    const admissions = await signUp(browser, 'admissions');
    people.push(admissions.id);
    await grantMembership(db, admissions.id, h.institution, ['admissions']);
    const a = admissions.page;
    await a.goto(`/school/${h.institution}/referrals`);
    await a.getByLabel("Check a visitor's pass code").fill('SCR-ZZZZ-ZZZZ');
    await a.getByRole('button', { name: 'Find introduction' }).click();
    await expect(a.getByText('No introduction in your school matches that code.')).toBeVisible();
    await a.getByLabel("Check a visitor's pass code").fill(code);
    await a.getByRole('button', { name: 'Find introduction' }).click();
    await expect(a).toHaveURL(new RegExp(`/school/${h.institution}/referrals/${referralId}$`));
    await a.getByRole('button', { name: 'Record response' }).click();
    await expect(a.getByRole('status').filter({ hasText: 'Acknowledgment recorded.' })).toBeVisible();
    await a.getByLabel('Latest step').selectOption('visited');
    await a.getByRole('button', { name: 'Save progress' }).click();
    await expect(a.getByRole('status').filter({ hasText: 'Progress recorded.' })).toBeVisible();
    // A stale version from an old tab is refused instead of overwriting.
    const stale = await a.request.post(`/api/v1/referrals/${referralId}`, {
      headers: ORIGIN,
      data: { action: 'progress', expectedVersion: 1, progress: 'applied', note: null },
    });
    expect(stale.status()).toBe(409);
    await a.getByLabel('Enrolment date').fill(new Date().toISOString().slice(0, 10));
    await a
      .getByLabel(/Evidence summary/)
      .fill('Synthetic admission register entry checked by the registrar.');
    await a.getByRole('button', { name: 'Report outcome' }).click();
    await expect(a.getByRole('status').filter({ hasText: 'Outcome reported.' })).toBeVisible();
    // The school cannot answer for the family.
    const forged = await a.request.post(`/api/v1/referrals/${referralId}`, {
      headers: ORIGIN,
      data: { action: 'family_statement', expectedVersion: 5, statement: 'confirmed', note: null },
    });
    expect([403, 409]).toContain(forged.status());

    // Family confirms the exact learner and intake.
    await f.goto(`/referrals/${referralId}/confirm`);
    await f.getByLabel('Yes, they enrolled in this programme and intake').check();
    await f.getByRole('button', { name: 'Send my answer' }).click();
    await expect(f.getByRole('status').filter({ hasText: 'Your answer is recorded' })).toBeVisible();

    // Another family learns nothing about this record.
    const other = await signUp(browser, 'otherfamily');
    people.push(other.id);
    const denied = await other.page.goto(`/referrals/${referralId}`);
    expect(denied?.status()).toBe(404);
    expect((await other.page.request.get(`/api/v1/referrals/${referralId}`)).status()).toBe(403);
    expect(
      (
        await other.page.request.post(`/api/v1/school/${h.institution}/pass-lookup`, {
          headers: ORIGIN,
          data: { code },
        })
      ).status(),
    ).toBe(403);

    // Independent reviewer with MFA confirms the enrolment.
    const reviewer = await signUp(browser, 'reviewer');
    people.push(reviewer.id);
    await grantStaff(db, reviewer.id, 'referral_reviewer');
    const withoutMfa = await reviewer.page.request.get(`/api/v1/referrals/${referralId}`);
    expect(withoutMfa.status()).toBe(403);
    await verifyMfa(reviewer.page);
    const record = await (await reviewer.page.request.get(`/api/v1/referrals/${referralId}`)).json();
    expect(record.viewer).toBe('staff');
    const review = await reviewer.page.request.post(`/api/v1/referrals/${referralId}`, {
      headers: ORIGIN,
      data: {
        action: 'review_enrolment',
        expectedVersion: record.version,
        decision: 'confirmed_eligible',
        reason: 'Register entry and family confirmation agree (synthetic).',
      },
    });
    expect(review.status()).toBe(200);

    await f.goto(`/referrals/${referralId}`);
    await expect(f.getByText('Enrolment confirmed').first()).toBeVisible();
    await expect(f.getByText(/RWF/)).toHaveCount(0);
    await a.goto(`/school/${h.institution}/referrals/${referralId}`);
    await expect(a.getByText('Scour confirmed the enrolment')).toBeVisible();
  } finally {
    await revokeAll(db, people);
    await db.end();
  }
});

test('T-FR24: guests are sent to sign-in and malformed ids are not found', async ({ page }) => {
  await page.goto('/referrals');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Freferrals$/);
  const api = await page.request.get('/api/v1/referrals/00000000-0000-4000-8000-000000000000');
  expect(api.status()).toBe(401);
});
