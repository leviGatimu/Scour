// T-FR21/T-FR22/T-FR23 browser journey: reviewed enrolment → commission approval → invoice → recorded and
// independently verified receipt → partial allocation → school dispute → finance resolution. Uses the seeded
// fictional fixed-fee agreement at horizon-international-demo (RWF 50,000). Synthetic local data only.
import { test, expect, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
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
  type Person,
} from './helpers';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15000 });

async function api(page: Page, path: string, data: unknown) {
  const r = await page.request.post('/api/v1/' + path, { headers: ORIGIN, data });
  return { status: r.status(), body: await r.json() };
}
async function version(page: Page, referral: string) {
  return (await (await page.request.get(`/api/v1/referrals/${referral}`)).json()).version as number;
}

test('commission ledger: approval, invoice, verified partial payment, dispute and resolution', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'One committed finance fixture per run.');
  test.setTimeout(240000);
  const db = database();
  const people: Person[] = [];
  try {
    await assertSynthetic(db);
    const s = await school(db, 'horizon-international-demo');
    const today = (await db.query("select ((now() at time zone 'Africa/Kigali')::date)::text d")).rows[0]
      .d as string;

    // Family registers a consented introduction through the real API.
    const family = await signUp(browser, 'family');
    people.push(family);
    const learner = await api(family.page, 'learners', {
      id: null,
      givenName: 'Ledger' + randomBytes(3).toString('hex'),
      level: 'secondary',
    });
    expect(learner.status).toBe(201);
    const created = await api(family.page, 'referrals', {
      idempotencyKey: crypto.randomUUID(),
      learnerId: learner.body.result.id,
      offeringId: s.offering,
      periodId: s.period,
      contactName: 'Fictional Parent',
      contactPhone: null,
      preferredContact: 'email',
      message: null,
      sharePhone: false,
      shareMessage: false,
      adultConfirmed: true,
      guardianConfirmed: true,
      consentVersion: 'referral-sharing-2026-10-13',
    });
    expect(created.status).toBe(201);
    expect(created.body.result.commissionable).toBe(true);
    const referral = created.body.result.id as string;

    // School admissions acknowledges and reports the enrolment; the family confirms it.
    const admissions = await signUp(browser, 'admissions');
    people.push(admissions);
    await grantMembership(db, admissions.id, s.institution, ['admissions', 'billing']);
    expect(
      (
        await api(admissions.page, `referrals/${referral}`, {
          action: 'acknowledge',
          expectedVersion: await version(admissions.page, referral),
          decision: 'accept',
          reason: null,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await api(admissions.page, `referrals/${referral}`, {
          action: 'enrolment_report',
          expectedVersion: await version(admissions.page, referral),
          outcome: 'enrolled',
          enrolledOn: today,
          evidenceSummary: 'Synthetic admission register entry checked.',
          evidenceReference: 'SYN-REG-E2E',
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await api(family.page, `referrals/${referral}`, {
          action: 'family_statement',
          expectedVersion: await version(family.page, referral),
          statement: 'confirmed',
          note: null,
        })
      ).status,
    ).toBe(200);

    // An independent referral reviewer (MFA) confirms the enrolment, then approves the commission in the UI.
    const reviewer = await signUp(browser, 'reviewer');
    people.push(reviewer);
    await grantStaff(db, reviewer.id, 'referral_reviewer');
    await verifyMfa(reviewer.page);
    expect(
      (
        await api(reviewer.page, `referrals/${referral}`, {
          action: 'review_enrolment',
          expectedVersion: await version(reviewer.page, referral),
          decision: 'confirmed_eligible',
          reason: 'Register entry and the family confirmation agree (synthetic).',
        })
      ).status,
    ).toBe(200);
    await reviewer.page.goto('/admin/commission');
    const awaiting = reviewer.page
      .locator('#awaiting li')
      .filter({ has: reviewer.page.locator(`a[href="/admin/referral-reviews/${referral}"]`) });
    await awaiting
      .getByLabel('Reason and evidence checked')
      .fill('Agreement v1 and reviewed enrolment checked.');
    await awaiting.getByRole('button', { name: 'Approve commission' }).click();
    await expect(reviewer.page.getByRole('status').filter({ hasText: 'Commission approved' })).toBeVisible();
    const entitlement = (
      await db.query(
        "select id,calculated_minor from public.commission_entitlements where referral_id=$1 and status<>'void'",
        [referral],
      )
    ).rows;
    expect(entitlement).toHaveLength(1);
    expect(entitlement[0].calculated_minor).toBe('50000');
    // A second approval, even with a fresh key, cannot create another entitlement.
    const again = await api(reviewer.page, 'commission', {
      action: 'approve',
      referralId: referral,
      eligibleTuitionMinor: null,
      reason: 'Second approval attempt for the same enrolment.',
      idempotencyKey: crypto.randomUUID(),
    });
    expect(again.status).toBe(409);
    expect(
      (
        await db.query(
          "select count(*)::int n from public.commission_entitlements where referral_id=$1 and status<>'void'",
          [referral],
        )
      ).rows[0].n,
    ).toBe(1);

    // Finance A invoices only this entitlement and records the bank receipt.
    const financeA = await signUp(browser, 'finance-a');
    people.push(financeA);
    await grantStaff(db, financeA.id, 'finance');
    await verifyMfa(financeA.page);
    await financeA.page.goto('/admin/commission?tab=invoice');
    const invoiceForm = financeA.page.locator('#invoice');
    await invoiceForm.getByLabel('School', { exact: true }).selectOption(s.institution);
    for (const box of await invoiceForm.getByRole('checkbox').all()) {
      if ((await box.getAttribute('value')) !== entitlement[0].id) await box.uncheck();
      else await box.check();
    }
    await invoiceForm.getByRole('button', { name: 'Issue invoice' }).click();
    await expect(financeA.page.getByRole('status').filter({ hasText: 'Invoice issued' })).toBeVisible();
    const invoice = (
      await db.query(
        'select i.id,i.number from public.commission_invoices i join public.commission_invoice_items it on it.invoice_id=i.id where it.entitlement_id=$1',
        [entitlement[0].id],
      )
    ).rows[0] as { id: string; number: string };
    expect(invoice.number).toMatch(/^SYN-INV-/);

    const reference = 'E2E-BANK-' + randomBytes(4).toString('hex').toUpperCase();
    // Ledger tasks are separate tabs (?tab=); receipts live in their own tab.
    await financeA.page.goto('/admin/commission?tab=receipts');
    await financeA.page.getByText('Record a payment receipt').click();
    await financeA.page.getByLabel('Paying school').selectOption(s.institution);
    await financeA.page.getByLabel('Bank or payment reference').fill(reference);
    await financeA.page.getByLabel('Amount received (RWF)').fill('30000');
    await financeA.page.getByLabel('Evidence checked').fill('Synthetic bank statement line matched.');
    await financeA.page.getByRole('button', { name: 'Record receipt' }).click();
    await expect(financeA.page.getByRole('status').filter({ hasText: 'Receipt recorded' })).toBeVisible();
    await financeA.page.reload();
    const ownReceipt = financeA.page.locator('#receipts li').filter({ hasText: reference });
    await expect(
      ownReceipt.getByText('You recorded this; another finance user must verify it.'),
    ).toBeVisible();

    // Finance B verifies independently and allocates a partial payment.
    const financeB = await signUp(browser, 'finance-b');
    people.push(financeB);
    await grantStaff(db, financeB.id, 'finance');
    await verifyMfa(financeB.page);
    await financeB.page.goto('/admin/commission?tab=receipts');
    const receipt = financeB.page.locator('#receipts li').filter({ hasText: reference });
    await receipt.getByLabel('Result').selectOption('yes');
    await receipt.getByLabel('What you checked').fill('Matched against the synthetic bank statement.');
    await receipt.getByRole('button', { name: 'Record verification' }).click();
    await expect(
      financeB.page.getByRole('status').filter({ hasText: 'Verification recorded' }),
    ).toBeVisible();
    await financeB.page.reload();
    const verified = financeB.page.locator('#receipts li').filter({ hasText: reference });
    await verified.getByLabel('Invoice', { exact: true }).selectOption(invoice.id);
    await verified.getByLabel('Amount to allocate (RWF)').fill('30000');
    await verified.getByRole('button', { name: 'Allocate payment' }).click();
    await expect(financeB.page.getByRole('status').filter({ hasText: 'Payment allocated' })).toBeVisible();

    await financeB.page.goto(`/admin/commission/invoices/${invoice.id}`);
    await financeB.page.reload();
    await expect(financeB.page.getByText('Partly paid').first()).toBeVisible();
    await expect(financeB.page.getByText('RWF 20,000').first()).toBeVisible();
    await expect(financeB.page.getByText('SYNTHETIC — not a real invoice')).toBeVisible();

    // The school's billing member disputes; finance resolves; history stays.
    await admissions.page.goto(`/school/${s.institution}/billing/${invoice.id}`);
    await admissions.page
      .getByLabel('What is wrong with this invoice?')
      .fill('We believe this learner applied before the introduction (synthetic).');
    await admissions.page.getByRole('button', { name: 'Dispute this invoice' }).click();
    await expect(admissions.page.getByRole('status').filter({ hasText: 'Dispute sent' })).toBeVisible();
    await admissions.page.reload();
    await expect(admissions.page.getByText('Your dispute is open')).toBeVisible();
    await expect(admissions.page.getByText('Disputed').first()).toBeVisible();

    await financeA.page.goto(`/admin/commission/invoices/${invoice.id}`);
    await financeA.page
      .getByLabel('Resolution')
      .fill('Checked the register dates; the introduction came first.');
    await financeA.page.getByRole('button', { name: 'Resolve dispute' }).click();
    await expect(financeA.page.getByRole('status').filter({ hasText: 'Dispute resolved' })).toBeVisible();
    await financeA.page.reload();
    await expect(financeA.page.getByText('Resolved', { exact: true })).toBeVisible();
    expect(
      (
        await db.query('select count(*)::int n from public.receipt_allocations where invoice_id=$1', [
          invoice.id,
        ])
      ).rows[0].n,
    ).toBe(1);
  } finally {
    await revokeAll(
      db,
      people.map((p) => p.id),
    );
    for (const p of people) await p.context.close();
    await db.end();
  }
});
