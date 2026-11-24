// T-FR22, T-FR23 (and the T-FR31 billing boundary): commission ledger behaviour at the database boundary.
// Concurrency cases need committed rows on separate connections; they leave labelled synthetic residue
// (append-only history cannot be deleted) in the local synthetic database only.
import { afterAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import {
  pool,
  world,
  seedWorld,
  rejects,
  activeAgreement,
  learner,
  introduce,
  version,
  FIXED_TERMS,
  type World,
} from './module-helpers';

afterAll(() => pool.end());

/** Takes a referral all the way to a reviewed, eligible enrolment. */
async function eligibleReferral(w: World, name = 'Aline') {
  const r = await introduce(w, await learner(w, 'family', name));
  await w.as('admissions');
  await w.c.query("select public.acknowledge_referral($1,$2,'accept',null)", [r.id, await version(w, r.id)]);
  await w.as('admissions');
  await w.c.query(
    "select public.report_enrolment($1,$2,'enrolled',current_date,'Synthetic admission register entry checked.','SYN-REG-1')",
    [r.id, await version(w, r.id)],
  );
  await w.as('family');
  await w.c.query("select public.submit_family_statement($1,$2,'confirmed',null)", [
    r.id,
    await version(w, r.id),
  ]);
  await w.as('reviewer', 'aal2');
  await w.c.query(
    "select public.review_enrolment($1,$2,'confirmed_eligible','Register entry and family confirmation agree.')",
    [r.id, await version(w, r.id)],
  );
  return r.id;
}

const approve = (w: World, referral: string, tuition: string | null = null, key = crypto.randomUUID()) =>
  w.c.query("select public.approve_commission($1,$2,'Evidence and agreement checked (synthetic).',$3) id", [
    referral,
    tuition,
    key,
  ]);

async function invoice(w: World, entitlements: string[], key = crypto.randomUUID()) {
  await w.as('finance', 'aal2');
  return (
    await w.c.query('select public.issue_commission_invoice($1,$2,current_date+30,$3) id', [
      w.school.institution,
      entitlements,
      key,
    ])
  ).rows[0].id as string;
}

async function figures(w: World, inv: string) {
  await w.owner();
  return (await w.c.query('select scour_private.invoice_figures($1) f', [inv])).rows[0].f;
}

describe('FR22 qualification and calculation', () => {
  it('approves one fixed commission and snapshots the agreed terms', () =>
    world(async (w) => {
      const v = await activeAgreement(w);
      const ref = await eligibleReferral(w);
      await w.as('reviewer', 'aal2');
      const key = crypto.randomUUID();
      const id = (await approve(w, ref, null, key)).rows[0].id;
      expect((await approve(w, ref, null, key)).rows[0].id).toBe(id);
      await rejects(w.c, async () => approve(w, ref), ['23505']);
      await w.owner();
      const e = (await w.c.query('select * from public.commission_entitlements where id=$1', [id])).rows[0];
      expect(e).toEqual(
        expect.objectContaining({ basis: 'fixed', calculated_minor: '50000', agreement_version_id: v }),
      );
    }));

  it('blocks a percentage commission without a tuition basis and rounds exactly with a cap', () =>
    world(async (w) => {
      await activeAgreement(w, {
        ...FIXED_TERMS,
        feeBasis: 'percentage',
        fixedFeeMinor: null,
        percentageBp: 1250,
        capMinor: '30000',
      });
      const ref = await eligibleReferral(w);
      await w.as('reviewer', 'aal2');
      await rejects(w.c, async () => approve(w, ref, null), ['23514']);
      // 12.5% of 180,004 = 22,500.5 → half_up 22,501 (below the 30,000 cap).
      const id = (await approve(w, ref, '180004')).rows[0].id;
      await w.owner();
      expect(
        (await w.c.query('select calculated_minor from public.commission_entitlements where id=$1', [id]))
          .rows[0].calculated_minor,
      ).toBe('22501');
      expect(
        (
          await w.c.query(
            "select scour_private.calculate_commission('percentage',null,1250,180004,null,'down') a",
          )
        ).rows[0].a,
      ).toBe('22500');
      expect(
        (
          await w.c.query(
            "select scour_private.calculate_commission('percentage',null,1250,999999,30000,'half_up') a",
          )
        ).rows[0].a,
      ).toBe('30000');
    }));

  it('keeps the original terms after a newer agreement version replaces them', () =>
    world(async (w) => {
      const first = await activeAgreement(w);
      const ref = await eligibleReferral(w);
      await w.owner();
      const agreement = (
        await w.c.query(
          'select a.id,a.reference from public.partner_agreements a join public.partner_agreement_versions v on v.agreement_id=a.id where v.id=$1',
          [first],
        )
      ).rows[0];
      await w.as('reviewer', 'aal2');
      const draft = (
        await w.c.query('select public.save_agreement_draft($1,$2,$3,$4,$5) v', [
          agreement.id,
          w.school.institution,
          agreement.reference,
          { ...FIXED_TERMS, fixedFeeMinor: '99000' },
          JSON.stringify([{ offeringId: w.school.offering, periodId: w.school.period }]),
        ])
      ).rows[0].v;
      await w.as('secondReviewer', 'aal2');
      await w.c.query(
        "select public.activate_agreement_version($1,'New fee for later intakes (synthetic).')",
        [draft],
      );
      await w.as('reviewer', 'aal2');
      const id = (await approve(w, ref)).rows[0].id;
      await w.owner();
      const e = (
        await w.c.query(
          'select calculated_minor,agreement_version_id from public.commission_entitlements where id=$1',
          [id],
        )
      ).rows[0];
      expect(e).toEqual({ calculated_minor: '50000', agreement_version_id: first });
    }));

  it('refuses unqualified, non-partner, school-staff and self-interested approvals', () =>
    world(async (w) => {
      const plain = await introduce(w, await learner(w, 'family', 'Nopartner'));
      await w.as('reviewer', 'aal2');
      await rejects(w.c, async () => approve(w, plain.id), ['23514']);
      await activeAgreement(w);
      const pending = await introduce(w, await learner(w, 'family', 'Pending'));
      await w.as('reviewer', 'aal2');
      await rejects(w.c, async () => approve(w, pending.id), ['23514']);
      const ref = await eligibleReferral(w);
      for (const who of ['admissions', 'finance', 'family'] as const) {
        await w.as(who, 'aal2');
        await rejects(w.c, async () => approve(w, ref), ['42501']);
      }
      await w.as('reviewer', 'aal1');
      await rejects(w.c, async () => approve(w, ref), ['42501']);
    }));

  it('makes the calculation snapshot immutable; corrections are recorded adjustments', () =>
    world(async (w) => {
      await activeAgreement(w);
      const ref = await eligibleReferral(w);
      await w.as('reviewer', 'aal2');
      const id = (await approve(w, ref)).rows[0].id;
      await w.c.query(
        "select public.adjust_commission($1,-5000,'Agreed goodwill reduction (synthetic).',$2)",
        [id, crypto.randomUUID()],
      );
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.adjust_commission($1,-50000,'Would go negative here.',$2)", [
            id,
            crypto.randomUUID(),
          ]),
        ['23514'],
      );
      await w.owner();
      await rejects(
        w.c,
        async () =>
          w.c.query('update public.commission_entitlements set calculated_minor=1 where id=$1', [id]),
        ['42501'],
      );
      expect((await w.c.query('select scour_private.entitlement_net($1) n', [id])).rows[0].n).toBe('45000');
    }));
});

describe('FR23 billing and reconciliation', () => {
  it('invoices once, tracks partial payment, verified receipts, refunds and credits without deleting history', () =>
    world(async (w) => {
      await activeAgreement(w);
      const ref = await eligibleReferral(w);
      await w.as('reviewer', 'aal2');
      const ent = (await approve(w, ref)).rows[0].id;
      const key = crypto.randomUUID();
      const inv = await invoice(w, [ent], key);
      expect(await invoice(w, [ent], key)).toBe(inv);
      await rejects(w.c, async () => invoice(w, [ent]), ['23505']);
      expect(await figures(w, inv)).toEqual(
        expect.objectContaining({ status: 'issued', balanceMinor: '50000' }),
      );

      await w.as('finance', 'aal2');
      const receipt = (
        await w.c.query(
          "select public.record_payment_receipt($1,'BANK-REF-001',30000,'RWF',current_date,'Synthetic bank statement line checked.') id",
          [w.school.institution],
        )
      ).rows[0].id;
      expect(
        (
          await w.c.query(
            "select public.record_payment_receipt($1,'BANK-REF-001',30000,'RWF',current_date,'Synthetic bank statement line checked.') id",
            [w.school.institution],
          )
        ).rows[0].id,
      ).toBe(receipt);
      await rejects(
        w.c,
        async () =>
          w.c.query(
            "select public.record_payment_receipt($1,'BANK-REF-001',99999,'RWF',current_date,'Different amount, same reference.')",
            [w.school.institution],
          ),
        ['23505'],
      );
      // Recorded is not paid: allocation needs a second person's verification.
      await rejects(
        w.c,
        async () =>
          w.c.query('select public.allocate_receipt($1,$2,30000,$3)', [receipt, inv, crypto.randomUUID()]),
        ['23514'],
      );
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.verify_payment_receipt($1,true,'Verifying my own entry here.')", [
            receipt,
          ]),
        ['42501'],
      );
      await w.as('secondFinance', 'aal2');
      await w.c.query("select public.verify_payment_receipt($1,true,'Matched against the bank statement.')", [
        receipt,
      ]);
      const allocKey = crypto.randomUUID();
      await w.c.query('select public.allocate_receipt($1,$2,30000,$3)', [receipt, inv, allocKey]);
      await w.c.query('select public.allocate_receipt($1,$2,30000,$3)', [receipt, inv, allocKey]);
      expect(await figures(w, inv)).toEqual(
        expect.objectContaining({ status: 'partially_paid', paidMinor: '30000', balanceMinor: '20000' }),
      );

      await w.as('finance', 'aal2');
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.credit_invoice($1,'refund',40000,'Refund larger than paid amount.',$2)", [
            inv,
            crypto.randomUUID(),
          ]),
        ['23514'],
      );
      await w.c.query(
        "select public.credit_invoice($1,'refund',10000,'Learner withdrew within the agreed window.',$2)",
        [inv, crypto.randomUUID()],
      );
      await w.c.query(
        "select public.credit_invoice($1,'credit_note',30000,'Remaining balance waived after withdrawal.',$2)",
        [inv, crypto.randomUUID()],
      );
      expect(await figures(w, inv)).toEqual(
        expect.objectContaining({
          status: 'paid',
          paidMinor: '20000',
          balanceMinor: '0',
          creditedMinor: '30000',
        }),
      );
      await w.owner();
      expect(
        (await w.c.query('select count(*)::int n from public.receipt_allocations where invoice_id=$1', [inv]))
          .rows[0].n,
      ).toBe(1);
      await rejects(
        w.c,
        async () => w.c.query('delete from public.receipt_allocations where invoice_id=$1', [inv]),
        ['42501'],
      );
    }));

  it('lets only the school billing member read and dispute its invoices', () =>
    world(async (w) => {
      await activeAgreement(w);
      const ref = await eligibleReferral(w);
      await w.as('reviewer', 'aal2');
      const inv = await invoice(w, [(await approve(w, ref)).rows[0].id]);
      await w.as('admissions');
      const bill = (await w.c.query('select public.school_billing($1) b', [w.school.institution])).rows[0].b;
      expect(bill[0]).toEqual(expect.objectContaining({ id: inv, synthetic: true }));
      expect(bill[0].items[0].learner).toBe('Aline');
      await w.c.query(
        "select public.dispute_invoice($1,'We believe this learner applied before the introduction.')",
        [inv],
      );
      expect((await figures(w, inv)).status).toBe('disputed');
      for (const who of ['otherSchool', 'hiring', 'family'] as const) {
        await w.as(who);
        await rejects(
          w.c,
          async () => w.c.query('select public.school_billing($1)', [w.school.institution]),
          ['42501'],
        );
        await rejects(
          w.c,
          async () =>
            w.c.query("select public.dispute_invoice($1,'Trying to dispute another invoice.')", [inv]),
          ['42501'],
        );
      }
      await w.as('finance', 'aal2');
      const ledger = (await w.c.query('select public.commission_ledger() l')).rows[0].l;
      expect(ledger.invoices[0].items[0].learner).toBeNull();
    }));

  it('cannot bill a teaching application (FR31 boundary)', () =>
    world(async (w) => {
      await w.as('reviewer', 'aal2');
      // A random identifier standing in for any non-referral record finds no referral to bill.
      await rejects(w.c, async () => approve(w, crypto.randomUUID()), ['42501']);
      await w.owner();
      const fks = (
        await w.c.query(
          "select confrelid::regclass::text t from pg_constraint where conrelid='public.commission_entitlements'::regclass and contype='f'",
        )
      ).rows.map((r) => r.t);
      expect(fks.some((t) => /application|vacanc|teacher/.test(t))).toBe(false);
    }));
});

describe('invoice_detail scope', () => {
  it('serves staff and the school billing member only, with learner names only for the school', () =>
    world(async (w) => {
      await activeAgreement(w);
      const ref = await eligibleReferral(w);
      await w.as('reviewer', 'aal2');
      const inv = await invoice(w, [(await approve(w, ref)).rows[0].id]);
      await w.as('admissions');
      expect((await w.c.query('select public.invoice_detail($1) d', [inv])).rows[0].d.items[0].learner).toBe(
        'Aline',
      );
      await w.as('finance', 'aal2');
      expect(
        (await w.c.query('select public.invoice_detail($1) d', [inv])).rows[0].d.items[0].learner,
      ).toBeNull();
      for (const who of ['otherSchool', 'hiring', 'family'] as const) {
        await w.as(who);
        await rejects(w.c, async () => w.c.query('select public.invoice_detail($1)', [inv]), ['42501']);
      }
      await w.as('finance', 'aal1');
      await rejects(w.c, async () => w.c.query('select public.invoice_detail($1)', [inv]), ['42501']);
    }));
});

describe('concurrency (committed synthetic rows)', () => {
  async function committedEligible() {
    const c = await pool.connect();
    try {
      await c.query('begin');
      // A dedicated school keeps committed concurrency rows away from the rolled-back cases.
      const w = { ...(await seedWorld(c, 'icyizere-academy')), c } as World;
      await activeAgreement(w);
      const ref = await eligibleReferral(w, 'Concurrent');
      await w.owner();
      await c.query('commit');
      return { w, ref, c };
    } catch (e) {
      await c.query('rollback');
      c.release();
      throw e;
    }
  }
  async function asStaff(c: pg.PoolClient, user: string) {
    await c.query('begin');
    await c.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: user, role: 'authenticated', aal: 'aal2' }),
    ]);
    await c.query('set local role authenticated');
  }

  it('creates at most one entitlement and one invoice under simultaneous requests', async () => {
    const { w, ref, c } = await committedEligible();
    c.release();
    const [a, b] = await Promise.all([pool.connect(), pool.connect()]);
    try {
      await asStaff(a, w.id.reviewer);
      await asStaff(b, w.id.secondReviewer);
      const results = await Promise.allSettled(
        [a, b].map(async (x) => {
          const r = await x.query(
            "select public.approve_commission($1,null,'Concurrent approval attempt (synthetic).',$2) id",
            [ref, crypto.randomUUID()],
          );
          await x.query('commit');
          return r.rows[0].id;
        }),
      );
      for (const x of [a, b]) await x.query('rollback').catch(() => undefined);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const failure = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
      expect(['23505', '40001']).toContain(failure.reason.code);
      const ent = (
        await pool.query(
          "select id from public.commission_entitlements where referral_id=$1 and status<>'void'",
          [ref],
        )
      ).rows;
      expect(ent).toHaveLength(1);

      await asStaff(a, w.id.finance);
      await asStaff(b, w.id.secondFinance);
      const invoices = await Promise.allSettled(
        [a, b].map(async (x) => {
          const r = await x.query('select public.issue_commission_invoice($1,$2,current_date+30,$3) id', [
            w.school.institution,
            [ent[0].id],
            crypto.randomUUID(),
          ]);
          await x.query('commit');
          return r.rows[0].id;
        }),
      );
      for (const x of [a, b]) await x.query('rollback').catch(() => undefined);
      expect(invoices.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(
        (
          await pool.query(
            'select count(*)::int n from public.commission_invoice_items where entitlement_id=$1',
            [ent[0].id],
          )
        ).rows[0].n,
      ).toBe(1);
    } finally {
      a.release();
      b.release();
      // Committed history stays (append-only); ending the agreement frees the intake for later runs.
      await pool.query(
        "update public.partner_agreement_versions set status='ended' where status='active' and agreement_id in (select id from public.partner_agreements where institution_id=$1)",
        [w.school.institution],
      );
      const ids = Object.values(w.id);
      await pool.query(
        'update public.school_memberships set revoked_at=now() where user_id=any($1) and revoked_at is null',
        [ids],
      );
      await pool.query(
        'update scour_private.staff_roles set revoked_at=now() where user_id=any($1) and revoked_at is null',
        [ids],
      );
    }
  });
});
