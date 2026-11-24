// Actual local managed auth and MFA; this suite never records passwords or authenticator secrets.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomBytes, createHmac } from 'node:crypto';
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15000 });
function codeFor(secret: string) {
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
async function createAccount(page: Page) {
  await page.goto('/sign-up?next=/workspace');
  await page
    .getByLabel('Email', { exact: true })
    .fill('scour-test-' + randomBytes(10).toString('hex') + '@example.invalid');
  await page.getByLabel('Password', { exact: true }).fill(randomBytes(24).toString('hex'));
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.waitForURL((u) => u.pathname === '/workspace');
  const result = await page.request.get('/api/v1/auth');
  expect(result.ok()).toBe(true);
  const data = await result.json();
  expect(data.signedIn).toBe(true);
  return data.userId as string;
}
async function propose(
  page: Page,
  offering: string,
  name: string,
  evidence: string,
  reason: string,
  draft = false,
) {
  await page.goto('/workspace');
  await page.getByLabel('Assigned campus and offering').selectOption(offering);
  await page.getByLabel('New programme name (optional)').fill(name);
  await page.getByLabel('Applicable reviewed evidence').selectOption(evidence);
  await page.getByLabel('Reason and applicability').fill(reason);
  if (draft) {
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Submit for review', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Submitted.' })).toBeVisible();
}
async function approve(page: Page, name: string) {
  await page.goto('/review');
  const form = page.locator('form').filter({ has: page.getByText('Programme: ' + name, { exact: true }) });
  await expect(form).toHaveCount(1);
  await form
    .getByLabel('Publication decision reason')
    .fill('Checked current synthetic evidence, scope and proposed facts independently.');
  const workspace = await (await page.request.get('/api/v1/workspace')).json();
  const proposal = workspace.proposals.find(
    (p: { changes: { programmeName?: string }; status: string }) =>
      p.changes.programmeName === name && p.status === 'submitted',
  );
  const [, repeat] = await Promise.all([
    form.getByRole('button', { name: 'Approve and publish', exact: true }).click(),
    page.request.post('/api/v1/review/proposals', {
      headers: { Origin: 'http://127.0.0.1:3102' },
      data: {
        id: proposal.id,
        decision: 'approve',
        reason: 'Concurrent independent review of the same synthetic proposal.',
      },
    }),
  ]);
  expect(repeat.status()).toBe(200);
  await expect(page.getByRole('status').filter({ hasText: 'Decision recorded' })).toBeVisible();
}
test('T-FR10/11: managed accounts, MFA, authority, private draft and independent publication', async ({
  browser,
}, info) => {
  test.skip(
    info.project.name !== 'desktop',
    'One isolated publication fixture; phone guest and form journeys run separately.',
  );
  test.setTimeout(120000);
  const url = process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
  if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname))
    throw Error('Operator fixtures require a loopback database.');
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  expect((await db.query('select environment from scour_private.settings')).rows[0].environment).toBe(
    'synthetic',
  );
  const fixture = (
    await db.query(
      "select i.id institution,i.name,i.slug,i.version,o.id offering,o.programme_name original from public.institutions i join public.offerings o on o.institution_id=i.id where i.slug='impano-secondary-demo'",
    )
  ).rows[0];
  const memberContext = await browser.newContext({ baseURL: 'http://127.0.0.1:3102' });
  const reviewerContext = await browser.newContext({ baseURL: 'http://127.0.0.1:3102' });
  const member = await memberContext.newPage();
  const reviewer = await reviewerContext.newPage();
  let memberId: string | undefined, reviewerId: string | undefined, evidenceId: string | undefined;
  try {
    memberId = await createAccount(member);
    reviewerId = await createAccount(reviewer);
    await db.query('insert into scour_private.reviewer_assignments(user_id,institution_id) values($1,$2)', [
      reviewerId,
      fixture.institution,
    ]);
    await member
      .getByRole('combobox', { name: 'Institution', exact: true })
      .selectOption(fixture.institution);
    await member.getByLabel('Your institutional role').fill('Synthetic school registrar');
    await member
      .getByLabel('Authority confirmation information')
      .fill('Fictional role checked with a known independent fixture source.');
    await member.getByRole('button', { name: 'Submit claim', exact: true }).click();
    await expect(member.getByText('Status: pending', { exact: true })).toBeVisible();
    await expect(
      member.getByText('An approved school assignment is required before drafting changes.'),
    ).toBeVisible();
    await reviewer.goto('/review');
    await expect(reviewer.getByRole('button', { name: 'Approve authority' })).toHaveCount(0);
    await reviewer.goto('/security');
    await reviewer.getByRole('button', { name: 'Set up authenticator' }).click();
    const secret = await reviewer.locator('code').innerText();
    await reviewer.getByLabel('Current six-digit code').fill(codeFor(secret));
    await reviewer.getByRole('button', { name: 'Verify authenticator' }).click();
    await expect(
      reviewer.getByRole('status').filter({ hasText: 'Two-factor authentication verified' }),
    ).toBeVisible();
    await reviewer.goto('/review');
    const claim = reviewer
      .locator('form')
      .filter({ has: reviewer.getByRole('heading', { name: fixture.name, exact: true }) })
      .filter({ has: reviewer.getByRole('button', { name: 'Approve authority' }) });
    await claim
      .getByLabel('Independent confirmation and source')
      .fill('Independent synthetic institutional register and fictional registrar confirmed.');
    await claim
      .getByLabel('Claim decision reason')
      .fill('Authority independently confirmed for this synthetic institution.');
    await claim.getByRole('button', { name: 'Approve authority' }).click();
    await expect(reviewer.getByRole('status').filter({ hasText: 'Decision recorded' })).toBeVisible();
    await reviewer.goto('/review/evidence');
    await reviewer
      .getByRole('combobox', { name: 'Institution', exact: true })
      .selectOption(fixture.institution);
    await reviewer.getByLabel('Public source title').fill('Synthetic programme-title review fixture');
    await reviewer
      .getByLabel('Public evidence summary')
      .fill('Current synthetic programme-title change and restoration are supported for this offering.');
    await reviewer.getByLabel('Private source reference').fill('Synthetic fixture document page 1');
    await reviewer
      .getByLabel('Private permission and review notes')
      .fill('Fictional fixture rights; independently reviewed for this local test only.');
    const today = new Date().toISOString().slice(0, 10);
    await reviewer.getByLabel('Observed on').fill(today);
    await reviewer.getByLabel('Review due on').fill('2027-06-30');
    const response = reviewer.waitForResponse(
      (r) => r.url().endsWith('/api/v1/review/evidence') && r.request().method() === 'POST',
    );
    await reviewer.getByRole('button', { name: 'Record reviewed evidence', exact: true }).click();
    const evidenceResponse = await response;
    expect(evidenceResponse.status()).toBe(201);
    evidenceId = (await evidenceResponse.json()).id;
    const name = 'Independently reviewed synthetic programme';
    await propose(
      member,
      fixture.offering,
      name,
      evidenceId!,
      'Synthetic programme review confirms this proposed title.',
      true,
    );
    expect(
      (await db.query('select programme_name from public.offerings where id=$1', [fixture.offering])).rows[0]
        .programme_name,
    ).toBe(fixture.original);
    const pending = (
      await db.query(
        "select count(*)::int n from public.school_proposals where author_id=$1 and status='submitted'",
        [memberId],
      )
    ).rows[0].n;
    expect(pending).toBe(1);
    await approve(reviewer, name);
    await member.goto('/schools/' + fixture.slug);
    await expect(member.getByText(name, { exact: true }).first()).toBeVisible();
    expect(
      (await db.query('select version from public.institutions where id=$1', [fixture.institution])).rows[0]
        .version,
    ).toBe(fixture.version + 1);
    await propose(
      member,
      fixture.offering,
      fixture.original,
      evidenceId!,
      'Restore the original fixture title through a reviewed compensating publication.',
    );
    await approve(reviewer, fixture.original);
    expect(
      (await db.query('select programme_name from public.offerings where id=$1', [fixture.offering])).rows[0]
        .programme_name,
    ).toBe(fixture.original);
    // Unique per run: corrections are retained, so an earlier run's identical report would also match.
    const unsafe = `<img src=x data-run="${randomBytes(4).toString('hex')}" onerror="window.__scourXss=1">`;
    const correction = await member.request.post('/api/v1/corrections', {
      headers: { Origin: 'http://127.0.0.1:3102' },
      data: {
        offeringId: fixture.offering,
        fact: 'programme',
        description: unsafe,
        sourceNote: 'Synthetic stored-XSS regression',
      },
    });
    expect(correction.status()).toBe(201);
    await reviewer.goto('/review/corrections');
    await expect(reviewer.getByText(unsafe, { exact: true })).toBeVisible();
    expect(await reviewer.evaluate(() => Object.prototype.hasOwnProperty.call(window, '__scourXss'))).toBe(
      false,
    );
    await expect(reviewer.locator('img[src="x"]')).toHaveCount(0);
    const correctionForm = reviewer
      .locator('form')
      .filter({ has: reviewer.getByText(unsafe, { exact: true }) });
    await correctionForm.getByLabel('Review status').selectOption('closed');
    await correctionForm
      .getByLabel('Evidence and decision reason')
      .fill('Synthetic hostile content safely rendered as text; fixture triage complete.');
    await correctionForm.getByRole('button', { name: 'Record triage decision' }).click();
    await expect(
      reviewer.getByRole('status').filter({ hasText: 'Correction review recorded' }),
    ).toBeVisible();
    await member.goto('/workspace');
    expect(
      (
        await new AxeBuilder({ page: member })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
    await reviewer.goto('/review');
    expect(
      (
        await new AxeBuilder({ page: reviewer })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
  } finally {
    // Preserve immutable publications and audit records; restore a changed fixture through the same publication contract.
    if (memberId && reviewerId) {
      await db.query('begin');
      try {
        await db.query("select set_config('request.jwt.claims',$1,true)", [
          JSON.stringify({ sub: reviewerId, role: 'authenticated', aal: 'aal2' }),
        ]);
        const current = (
          await db.query(
            'select i.version,o.programme_name from public.institutions i join public.offerings o on o.institution_id=i.id where o.id=$1',
            [fixture.offering],
          )
        ).rows[0];
        if (current.programme_name !== fixture.original && evidenceId) {
          await db.query("select set_config('request.jwt.claims',$1,true)", [
            JSON.stringify({ sub: memberId, role: 'authenticated', aal: 'aal1' }),
          ]);
          const proposal = (
            await db.query('select public.save_school_proposal(null,$1,$2,$3,$4,$5,$6,true) id', [
              fixture.institution,
              fixture.offering,
              current.version,
              { programmeName: fixture.original },
              evidenceId,
              'Compensating restoration after interrupted synthetic browser test',
            ])
          ).rows[0].id;
          await db.query("select set_config('request.jwt.claims',$1,true)", [
            JSON.stringify({ sub: reviewerId, role: 'authenticated', aal: 'aal2' }),
          ]);
          await db.query(
            "select public.decide_school_proposal($1,'approve','Independent synthetic fixture restoration')",
            [proposal],
          );
        }
        await db.query(
          "select public.revoke_school_membership($1,$2,'Synthetic browser fixture completed; authority revoked')",
          [memberId, fixture.institution],
        );
        await db.query(
          'update scour_private.reviewer_assignments set revoked_at=now() where user_id=$1 and institution_id=$2',
          [reviewerId, fixture.institution],
        );
        await db.query('commit');
      } catch (e) {
        await db.query('rollback');
        throw e;
      }
    }
    await memberContext.close();
    await reviewerContext.close();
    await db.end();
  }
});
