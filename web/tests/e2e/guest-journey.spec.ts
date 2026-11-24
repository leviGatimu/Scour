// Guest journeys against the synthetic fixture catalogue (synthetic-2026-10-07.1).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function searchFor(page: Page, text: string) {
  await page.goto('/search');
  await page.getByLabel('Describe the school you’re looking for').fill(text);
  await page.getByRole('button', { name: /^Search$/ }).click();
}

test('T-FR01: a guest goes from home to comparison without an account', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Find the right school for you.' })).toBeVisible();
  await page
    .getByLabel('Describe the school you need')
    .fill('A day secondary school in Kigali under 250,000 RWF per term');
  await page
    .getByRole('button', { name: /^Search/ })
    .first()
    .click();

  await expect(page).toHaveURL(/\/search$/); // request text is not in the URL
  const heading = page.getByRole('heading', { name: /options? meets? your needs/ });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(page.getByText(/basic request reader \(keyword rules, not AI\)/)).toBeVisible();

  // Open a confirmed school, save it and add it to comparison.
  await page.getByRole('link', { name: 'Umucyo Community School', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Umucyo Community School' })).toBeVisible();
  await expect(page.getByText('Fictional demo profile').first()).toBeVisible();
  await page.getByRole('button', { name: /^Save/ }).click();
  await page.getByRole('button', { name: /^Compare/ }).click();
  await expect(page.getByRole('link', { name: /Saved\s*1/ })).toBeVisible();

  await page.goBack();
  await page.getByRole('button', { name: /^Compare Amahoro Learning Academy/ }).click();
  // Compare is a selection task: the comparison tray appears once something is chosen.
  await page
    .getByRole('region', { name: 'Comparison selection' })
    .getByRole('link', { name: 'Open comparison' })
    .click();
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader', { name: /Umucyo Community School/ })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: /Amahoro Learning Academy/ })).toBeVisible();
  await expect(table.getByText('150,000 RWF')).toBeVisible();
});

test('T-FR04 / BR06: budget equality passes, one step above fails, unknown fees need confirmation', async ({
  page,
}) => {
  await searchFor(page, 'day secondary school in Kigali, budget 250000 RWF per term');
  const results = page.locator('section[aria-labelledby="results-heading"]');
  await expect(results.getByRole('heading', { name: /options meet your needs/ })).toBeVisible();
  // Inzira: 200,000 + 50,000 = exactly 250,000 → confirmed.
  await expect(
    results.getByRole('article').filter({ hasText: 'Inzira Secondary School' }).getByText('250,000 RWF'),
  ).toBeVisible();
  // Urumuri: 255,000 → excluded, not shown.
  await expect(results.getByText('Urumuri Secondary (demo)')).toHaveCount(0);
  // Icyizere: unknown required charges → needs confirmation, shown as not confirmed, never as a number.
  const worth = page.getByRole('heading', { name: 'Worth checking, with facts still missing.' });
  await expect(worth).toBeVisible();
  const icyizere = results.getByRole('article').filter({ hasText: 'Icyizere Academy' });
  await expect(icyizere.getByText('Not confirmed', { exact: true })).toBeVisible();
  await expect(results.getByText(/have a compulsory total above your budget/)).toBeVisible();
});

test('T-FR03: missing essentials ask for clarification instead of guessing', async ({ page }) => {
  await searchFor(page, 'secondary school in Kigali under 200000 RWF');
  await expect(page.getByRole('heading', { name: 'A few details first.' })).toBeVisible();
  await expect(page.getByText('Is this per term or per year?')).toBeVisible();
  // The amount the visitor typed is kept for them.
  await expect(page.getByLabel('Most you can pay for compulsory costs')).toHaveValue('200000');
});

test('Partial evaluation needs explicit consent and keeps unassessed needs visible', async ({ page }) => {
  await searchFor(
    page,
    'day secondary in Kigali under 300000 RWF per term with learning support for dyslexia',
  );
  await expect(page.getByRole('heading', { name: 'Some of your needs can’t be checked yet.' })).toBeVisible();
  await page.getByRole('button', { name: 'Show matches for the needs we can check' }).click();
  await expect(page.getByRole('heading', { name: /the needs we could check/ })).toBeVisible();
  await expect(page.getByText(/Not assessed: .*support/)).toBeVisible();
});

test('T-FR14: no coverage is different from no matching options', async ({ page }) => {
  await searchFor(page, 'nursery school in Rwamagana, day, any budget');
  await expect(page.getByRole('heading', { name: 'Scour doesn’t cover this yet.' })).toBeVisible();
  await expect(page.getByText(/does not mean there are no schools there/)).toBeVisible();
});

test('T-FR15: a dependency failure keeps the request and offers retry, with no invented results', async ({
  page,
}) => {
  await page.route('**/api/v1/search', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({
        error: {
          code: 'catalogue_unavailable',
          message: 'The school catalogue is temporarily unavailable.',
          fieldErrors: [],
          retryable: true,
          requestId: 'x',
        },
      }),
    }),
  );
  await searchFor(page, 'day secondary school in Kigali, budget 250000 RWF per term');
  await expect(page.getByRole('alert').filter({ hasText: 'We couldn’t complete the search' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByLabel('Describe the school you’re looking for')).toHaveValue(
    'day secondary school in Kigali, budget 250000 RWF per term',
  );
  await expect(page.getByRole('article')).toHaveCount(0);
});

test('Editing needs during a slow search discards the older response', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/v1/search', async (route) => {
    calls += 1;
    if (calls === 1) await new Promise((r) => setTimeout(r, 2500)); // first (stale) response arrives late
    await route.continue();
  });
  const pendingSearch = page.waitForRequest((r) => r.url().endsWith('/api/v1/search'));
  await searchFor(page, 'day secondary school in Kigali, budget 250000 RWF per term');
  await pendingSearch;
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  // Edit while the first search is still running.
  await page.getByLabel('Education level').selectOption('primary');
  await page.getByRole('button', { name: 'Search with these needs' }).click();
  await expect(
    page.getByRole('heading', { name: /meets? your needs|No confirmed fit|No option/ }),
  ).toBeVisible();
  await page.waitForTimeout(3000);
  // Only primary results are on screen; the late secondary response never replaced them.
  await expect(page.locator('article').filter({ hasText: 'Secondary ·' })).toHaveCount(0);
});

test('T-FR07: a fourth comparison choice is rejected without losing the first three', async ({ page }) => {
  await page.goto('/schools?level=secondary&area=kigali');
  const compareButtons = page.getByRole('button', { name: /^Compare / });
  for (let i = 0; i < 3; i++) await compareButtons.nth(i).click();
  await compareButtons.nth(3).click();
  await expect(page.getByText(/You can compare three options at a time/).first()).toBeVisible();
  await page.goto('/compare');
  await expect(page.getByText('3 of 3 selected')).toBeVisible();
  await expect(page.getByRole('table').getByRole('columnheader')).toHaveCount(3);
});

test('T-FR06: a multi-campus institution keeps fees tied to the selected campus and offering', async ({
  page,
}) => {
  await page.goto('/schools/ishami-schools-demo');
  await expect(page.getByText(/has 3 published options/)).toBeVisible();
  await page.getByRole('link', { name: /Ishami Musanze campus/ }).click();
  await expect(page.getByRole('cell', { name: 'Boarding and meals' })).toHaveCount(0); // row header, not cell
  await expect(page.getByRole('rowheader', { name: /Boarding and meals/ })).toBeVisible();
  await expect(
    page.getByRole('complementary', { name: 'Cost and contact' }).getByText('380,000 RWF'),
  ).toBeVisible();
});

test('T-FR09: synthetic contacts are reviewed but cannot be opened', async ({ page }) => {
  await page.goto('/schools/amahoro-learning-academy');
  await page.getByRole('button', { name: "School's own contact details" }).click();
  const dialog = page.getByRole('dialog', { name: /Before you contact/ });
  await expect(dialog.getByText(/not a real contact and cannot be opened/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.goto('/schools/isano-primary-demo');
  await expect(page.getByText(/No reviewed contact route is published/)).toBeVisible();
});

test('Stale and disputed fees are labelled, never presented as current', async ({ page }) => {
  await page.goto('/schools/agaciro-secondary-demo');
  await expect(page.getByText(/This is an earlier period; current fees are not published/)).toBeVisible();
  await expect(
    page.getByRole('complementary', { name: 'Cost and contact' }).getByText('Not confirmed'),
  ).toBeVisible();
  await page.goto('/schools/ineza-academy-demo');
  await expect(page.getByText('Disputed').first()).toBeVisible();
});

for (const path of [
  '/',
  '/search',
  '/schools',
  '/schools/ishami-schools-demo',
  '/compare',
  '/coverage',
  '/privacy',
]) {
  test(`T-N03 automated accessibility scan: ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
  });
}

test('No page-wide horizontal overflow on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  for (const path of ['/', '/search', '/schools', '/schools/ishami-schools-demo', '/compare', '/coverage']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
