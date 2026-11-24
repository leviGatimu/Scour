// Authentication journeys against local Supabase Auth and local mail capture (Mailpit). Fictional accounts only.
import { test, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { BASE, signUp } from './helpers';

const MAILPIT = 'http://127.0.0.1:54324';

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'desktop', 'Account lifecycle runs once on desktop.');
});

test('sign-up returns to the intended task, and /login is an alias', async ({ browser, page }) => {
  const person = await signUp(browser, 'intent', '/jobs');
  await expect(person.page).toHaveURL(/\/jobs$/);
  await person.page.goto('/account');
  await expect(person.page.getByRole('heading', { name: 'Your account' })).toBeVisible();
  // The header shows a stable account menu (not a Sign in link) once the session is confirmed.
  await expect(person.page.getByRole('button', { name: 'Your account menu' })).toBeVisible();
  await person.context.close();
  await page.goto('/login?next=/referrals');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Freferrals$/);
});

test('sign-in ignores off-site return paths and shows safe errors', async ({ browser, page }) => {
  const person = await signUp(browser, 'redirect');
  await person.page.getByRole('button', { name: 'Sign out' }).click();
  await expect(person.page).toHaveURL(`${BASE}/`);
  await person.context.close();
  await page.goto('/sign-in?next=https://evil.example/steal');
  await page.getByLabel('Email', { exact: true }).fill(person.email);
  await page.getByLabel('Password', { exact: true }).fill('wrong-password-for-test');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Check your email and password' })).toBeVisible();
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByLabel('Password', { exact: true }).fill(person.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(`${BASE}/account`);
});

test('private pages send signed-out visitors to sign-in and back', async ({ browser, page }) => {
  await page.goto('/referrals');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Freferrals/);
  const person = await signUp(browser, 'return');
  await page.getByLabel('Email', { exact: true }).fill(person.email);
  await page.getByLabel('Password', { exact: true }).fill(person.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(`${BASE}/referrals`);
  await person.context.close();
});

test('password recovery is non-enumerating and completes through the emailed link', async ({
  browser,
  page,
}) => {
  await page.goto('/forgot-password');
  await page
    .getByLabel('Email', { exact: true })
    .fill(`nobody-${randomBytes(4).toString('hex')}@example.invalid`);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  const unknown = await page.getByRole('status').innerText();

  const person = await signUp(browser, 'recover');
  await person.context.close();
  const mail = await browser.newContext({ baseURL: BASE });
  const p = await mail.newPage();
  await p.goto('/forgot-password');
  await p.getByLabel('Email', { exact: true }).fill(person.email);
  await p.getByRole('button', { name: 'Send reset link' }).click();
  expect(await p.getByRole('status').innerText()).toBe(unknown);

  // Local mail capture only; no real email leaves this machine.
  let link = '';
  await expect
    .poll(
      async () => {
        const r = await p.request.get(
          `${MAILPIT}/api/v1/search?query=${encodeURIComponent('to:' + person.email)}`,
        );
        const list = await r.json();
        const id = list.messages?.[0]?.ID;
        if (!id) return '';
        const message = await (await p.request.get(`${MAILPIT}/api/v1/message/${id}`)).json();
        link =
          (String(message.Text ?? '') + String(message.HTML ?? '')).match(
            /https?:\/\/[^\s"'<>]+verify[^\s"'<>]+/,
          )?.[0] ?? '';
        return link;
      },
      { timeout: 15000 },
    )
    .not.toBe('');
  await p.goto(link.replaceAll('&amp;', '&'));
  await expect(p).toHaveURL(/\/reset-password$/);
  const fresh = randomBytes(16).toString('hex');
  await p.getByLabel('New password', { exact: true }).fill(fresh);
  await p.getByLabel('Repeat new password', { exact: true }).fill(fresh);
  await p.getByRole('button', { name: 'Save new password' }).click();
  await expect(p).toHaveURL(/\/account\?updated=password$/);
  await expect(p.getByRole('status')).toContainText('Your new password is saved');
  await mail.close();
});

test('an invalid email link explains what to do next', async ({ page }) => {
  await page.goto('/auth/callback?code=not-a-real-code');
  await expect(page).toHaveURL(/\/auth\/error\?reason=/);
  await expect(page.getByRole('link', { name: 'Reset my password' })).toBeVisible();
  await page.goto('/reset-password');
  await expect(page.getByRole('alert').filter({ hasText: 'no longer valid' })).toBeVisible();
});
