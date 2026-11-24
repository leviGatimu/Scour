// Responsive layout audit: representative pages from every layout family at 360, 768 and 1440 px.
// Checks horizontal overflow, page errors and serious axe violations; saves screenshots for human review.
// Run explicitly: SCOUR_LAYOUT_AUDIT=1 npx playwright test layout-audit --project=desktop
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { database, grantMembership, grantStaff, revokeAll, school, signUp, verifyMfa } from './helpers';

const OUT = path.resolve(import.meta.dirname, '../../../outputs/UI-Pages/screenshots');
const WIDTHS = [360, 768, 1440];

test.skip(!process.env.SCOUR_LAYOUT_AUDIT, 'Layout audit runs on request (SCOUR_LAYOUT_AUDIT=1).');
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'Widths are set explicitly.'));

async function audit(page: Page, name: string, url: string, findings: string[]) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto(url);
    expect(response?.status(), `${url} status`).toBeLessThan(500);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) findings.push(`${name} @${width}px overflows by ${overflow}px`);
    await page.screenshot({ path: `${OUT}/${name}-${width}.png`, fullPage: true });
  }
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  for (const v of axe.violations.filter((x) => ['serious', 'critical'].includes(x.impact ?? '')))
    findings.push(`${name}: axe ${v.id} (${v.nodes.length})`);
  for (const e of errors) findings.push(`${name}: page error ${e.slice(0, 120)}`);
}

test('every layout family renders without overflow, errors or serious axe violations', async ({
  page,
  browser,
}) => {
  test.setTimeout(600000);
  const findings: string[] = [];
  const publicPages: [string, string][] = [
    ['home', '/'],
    ['search', '/search'],
    ['schools', '/schools'],
    ['school-profile', '/schools/horizon-international-demo'],
    ['compare', '/compare'],
    ['jobs', '/jobs'],
    ['coverage', '/coverage'],
    ['for-schools', '/for-schools'],
    ['sign-in', '/sign-in'],
    ['sign-up', '/sign-up'],
    ['forgot-password', '/forgot-password'],
  ];
  for (const [name, url] of publicPages) await audit(page, name, url, findings);

  const db = database();
  const horizon = await school(db, 'horizon-international-demo');
  const person = await signUp(browser, 'layout');
  try {
    await grantMembership(db, person.id, horizon.institution, ['admissions', 'hiring', 'billing', 'profile']);
    await grantStaff(db, person.id, 'vacancy_moderator');
    await grantStaff(db, person.id, 'finance');
    const jobs = (
      await db.query(
        "select id from public.vacancies where status='published' and institution_id=$1 limit 1",
        [horizon.institution],
      )
    ).rows;
    const privatePages: [string, string][] = [
      ['account', '/account'],
      ['referrals', '/referrals'],
      ['teacher', '/teacher'],
      ['teacher-profile', '/teacher/profile'],
      ['introduce', `/schools/${horizon.slug}/introduce?offering=${horizon.offering}`],
      ['school-overview', `/school/${horizon.institution}`],
      ['school-referrals', `/school/${horizon.institution}/referrals`],
      ['school-jobs', `/school/${horizon.institution}/jobs`],
      ['school-job-new', `/school/${horizon.institution}/jobs/new`],
      ['school-billing', `/school/${horizon.institution}/billing`],
      ['workspace', '/workspace'],
    ];
    if (jobs[0])
      privatePages.push(['job-detail', `/jobs/${jobs[0].id}`], ['job-apply', `/jobs/${jobs[0].id}/apply`]);
    for (const [name, url] of privatePages) await audit(person.page, name, url, findings);
    await verifyMfa(person.page);
    for (const [name, url] of [
      ['admin', '/admin'],
      ['admin-commission', '/admin/commission'],
      ['admin-agreements', '/admin/agreements'],
      ['admin-vacancies', '/admin/vacancy-reviews'],
    ] as [string, string][])
      await audit(person.page, name, url, findings);
  } finally {
    await revokeAll(db, [person.id]);
    await db.end();
    await person.context.close();
  }
  console.log(JSON.stringify({ findings }, null, 2));
  expect(findings).toEqual([]);
});
