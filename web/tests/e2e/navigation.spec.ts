// Role-based navigation: each person sees only destinations their verified capabilities allow, and route
// identifiers never unlock another school's or another role's pages.
import { test, expect } from '@playwright/test';
import { database, grantMembership, grantStaff, revokeAll, school, signUp, verifyMfa } from './helpers';

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'desktop', 'Role fixtures run once on desktop.');
});

test('navigation and access follow capabilities, not URLs', async ({ browser }) => {
  test.setTimeout(120000);
  const db = database();
  const horizon = await school(db, 'horizon-international-demo');
  const other = await school(db, 'umucyo-community-school');
  const family = await signUp(browser, 'nav-family');
  const admissions = await signUp(browser, 'nav-admissions');
  const staff = await signUp(browser, 'nav-staff');
  try {
    // Ordinary new account: an optional purpose choice (family, teacher, school claim), no school or staff areas.
    await family.page.goto('/account');
    await expect(family.page.getByRole('heading', { name: 'What brings you to Scour?' })).toBeVisible();
    await expect(family.page.getByRole('link', { name: /Find a teaching job/ })).toBeVisible();
    await expect(family.page.getByRole('link', { name: /Open queues|Verify now/ })).toHaveCount(0);
    await expect(family.page.getByRole('heading', { name: 'Scour staff' })).toHaveCount(0);
    await family.page.goto(`/school/${horizon.institution}`);
    await expect(family.page.getByRole('heading', { name: /find that page/ })).toBeVisible();
    await family.page.goto('/admin');
    await expect(family.page.getByRole('alert').filter({ hasText: 'the staff workspace' })).toBeVisible();

    // Admissions-only member: introductions but not billing or hiring; another school stays hidden.
    await grantMembership(db, admissions.id, horizon.institution, ['admissions']);
    await admissions.page.goto(`/school/${horizon.institution}`);
    const nav = admissions.page.getByRole('navigation', { name: 'School workspace navigation' }).first();
    await expect(nav.getByRole('link', { name: 'Introductions' })).toHaveCount(1);
    await expect(nav.getByRole('link', { name: 'Billing' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Vacancies and applicants' })).toHaveCount(0);
    await admissions.page.goto(`/school/${other.institution}`);
    await expect(admissions.page.getByRole('heading', { name: /find that page/ })).toBeVisible();
    // Direct API use is refused by the database even with a valid session.
    const billing = await admissions.page.request.post(`/api/v1/invoices/${crypto.randomUUID()}/disputes`, {
      headers: { Origin: 'http://127.0.0.1:3102' },
      data: { reason: 'Trying to dispute without billing permission.' },
    });
    expect(billing.status()).toBe(403);

    // Staff: role destinations appear, but queues need a verified authenticator first.
    await grantStaff(db, staff.id, 'vacancy_moderator');
    await staff.page.goto('/admin');
    await expect(
      staff.page.getByRole('alert').filter({ hasText: 'Verify your authenticator' }),
    ).toBeVisible();
    await verifyMfa(staff.page);
    await staff.page.goto('/admin');
    const staffNav = staff.page.getByRole('navigation', { name: 'Scour staff navigation' }).first();
    await expect(staffNav.getByRole('link', { name: 'Vacancy moderation' })).toHaveCount(1);
    await expect(staffNav.getByRole('link', { name: 'Commission and invoices' })).toHaveCount(0);

    // Revocation takes effect on the next request.
    await revokeAll(db, [admissions.id]);
    await admissions.page.goto(`/school/${horizon.institution}`);
    await expect(admissions.page.getByRole('heading', { name: /find that page/ })).toBeVisible();
  } finally {
    await revokeAll(db, [family.id, admissions.id, staff.id]);
    await db.end();
    for (const p of [family, admissions, staff]) await p.context.close();
  }
});
