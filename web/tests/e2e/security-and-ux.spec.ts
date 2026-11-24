import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('T-N01: private mutations reject forged origin and guest identity', async ({ request }) => {
  for (const headers of [{ Origin: 'https://evil.example' }, {}] as Record<string, string>[]) {
    const r = await request.post('/api/v1/claims', { headers, data: {} });
    expect(r.status()).toBe(403);
  }
  const r = await request.post('/api/v1/claims', { headers: { Origin: 'http://127.0.0.1:3102' }, data: {} });
  expect(r.status()).toBe(401);
});
test('T-N02: oversized input and invalid JSON fail without disclosing input', async ({ request }) => {
  const r = await request.post('/api/v1/search', {
    headers: { 'Content-Type': 'application/json' },
    data: 'x'.repeat(20000),
  });
  expect(r.status()).toBe(413);
  expect((await r.text()).length).toBeLessThan(2000);
  const bad = await request.post('/api/v1/search', {
    headers: { 'Content-Type': 'application/json' },
    // Raw bytes: a plain string would be JSON-encoded by Playwright and arrive as valid JSON.
    data: Buffer.from('{bad'),
  });
  expect(bad.status()).toBe(400);
});
test('T-N02: home request is not submitted into URLs when JavaScript is unavailable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://127.0.0.1:3102' });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await page.getByLabel('Describe the school you need').fill('private synthetic request marker');
    await page
      .getByRole('button', { name: /^Search/ })
      .first()
      .click();
    await expect(page).not.toHaveURL(/private|request=/);
    // Chromium's JavaScript-disabled emulation still parses <noscript> as raw text, so assert the served guidance.
    expect(await page.locator('noscript').first().textContent()).toContain('Search needs JavaScript.');
  } finally {
    await context.close();
  }
});
test('T-N03: keyboard skip link and contact dialog restore focus', async ({ page }) => {
  await page.goto('/schools/amahoro-learning-academy');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');
  const button = page.getByRole('button', { name: "School's own contact details" });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(button).toBeFocused();
});
test('T-FR08: shortlist is temporary, bounded and clearable', async ({ page }) => {
  await page.goto('/schools/amahoro-learning-academy');
  await page.getByRole('button', { name: /^Save/ }).click();
  await page.reload();
  await expect(page.getByRole('link', { name: /Saved\s*1/ })).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Clear Scour data in this browser' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Cleared.' })).toBeVisible();
  expect(
    await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('scour.'))),
  ).toEqual([]);
  await page.goto('/shortlist');
  await expect(page.getByRole('article')).toHaveCount(0);
});
test('T-FR05: catalogue pages reach all options without repeating the first page', async ({ page }) => {
  // 24 options per page; following "More results" visits every option exactly once.
  await page.goto('/schools');
  const seen = new Set<string>();
  for (;;) {
    // Each card's heading links to its own offering; names can repeat across a school's offerings.
    const offerings = await page
      .locator('article h3 a')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(offerings.length).toBeLessThanOrEqual(24);
    for (const o of offerings) {
      expect(seen.has(o), `${o} repeated`).toBe(false);
      seen.add(o);
    }
    const more = page.getByRole('link', { name: 'More results', exact: true });
    if ((await more.count()) === 0) break;
    const before = page.url();
    await more.click();
    await page.waitForURL((u) => u.toString() !== before);
    await expect(page.getByRole('link', { name: 'First page', exact: true })).toBeVisible();
  }
  expect(seen.size).toBe(63);
});
test('T-N03: tablet layout and supporting pages remain accessible', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  for (const path of ['/', '/guides', '/visit', '/sign-in', '/report']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(
      true,
    );
    expect(
      (
        await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
  }
});
test('T-N03: reduced motion honours the browser preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).not.toBe(
    'smooth',
  );
});

test('T-FR10: an invalid managed session redirects safely without granting authority', async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: 'sb-127-auth-token',
      value: 'invalid-session-fixture',
      url: 'http://127.0.0.1:3102',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
  await page.goto('/workspace');
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Claim your school page' })).toHaveCount(0);
});

test('T-FR08: blocked browser storage still permits an in-page selection', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem() {
          throw Error('Blocked');
        },
        setItem() {
          throw Error('Blocked');
        },
        removeItem() {
          throw Error('Blocked');
        },
      },
    });
  });
  await page.goto('/schools/amahoro-learning-academy');
  await page.getByRole('button', { name: /^Save/ }).click();
  await expect(page.getByRole('link', { name: /Saved\s*1/ })).toBeVisible();
});
test('T-N02: an expired handoff never restores private request text', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    sessionStorage.setItem(
      'scour.search.handoff',
      JSON.stringify({ kind: 'text', text: 'expired private fixture marker', expiresAt: Date.now() - 1 }),
    ),
  );
  await page.goto('/search');
  await expect(page.getByLabel('Describe the school you’re looking for')).toHaveValue('');
});
