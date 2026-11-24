// T-FR17–T-FR21, T-FR24: referral boundaries against the real database roles. Every case rolls back.
import { afterAll, describe, expect, it } from 'vitest';
import {
  pool,
  world,
  rejects,
  activeAgreement,
  learner,
  introduce,
  version,
  FIXED_TERMS,
  REQUIRED_FIELDS,
  type World,
} from './module-helpers';

afterAll(() => pool.end());

async function detail(w: World, id: string) {
  return (await w.c.query('select public.referral_detail($1) d', [id])).rows[0].d;
}

async function toReportedEnrolment(w: World, id: string) {
  await w.as('admissions');
  await w.c.query("select public.acknowledge_referral($1,$2,'accept',null)", [id, await version(w, id)]);
  await w.as('admissions');
  await w.c.query(
    "select public.report_enrolment($1,$2,'enrolled',current_date,'Synthetic admission register entry checked.','SYN-REG-1')",
    [id, await version(w, id)],
  );
}

describe('FR17 partner terms and free choice', () => {
  it('labels an introduction non-commissionable without active terms and commissionable with them', () =>
    world(async (w) => {
      const l = await learner(w);
      const plain = await introduce(w, l);
      expect(plain.commissionable).toBe(false);
      await w.as('family');
      await w.c.query("select public.cancel_referral($1,$2,'Testing a second intake path.')", [
        plain.id,
        plain.version,
      ]);
      await activeAgreement(w);
      const partner = await introduce(w, l);
      expect(partner.commissionable).toBe(true);
    }));

  it('refuses to activate incomplete terms ("Not configured") or self-reviewed terms', () =>
    world(async (w) => {
      await w.as('reviewer', 'aal2');
      const { feeBasis: _f, fixedFeeMinor: _x, ...incomplete } = FIXED_TERMS;
      const v = (
        await w.c.query('select public.save_agreement_draft(null,$1,$2,$3,$4) v', [
          w.school.institution,
          'SYN-INCOMPLETE-' + crypto.randomUUID().slice(0, 4).toUpperCase(),
          incomplete,
          JSON.stringify([{ offeringId: w.school.offering, periodId: w.school.period }]),
        ])
      ).rows[0].v;
      await rejects(
        w.c,
        () => w.c.query("select public.activate_agreement_version($1,'Self review attempt here.')", [v]),
        ['42501'],
      );
      await w.as('secondReviewer', 'aal2');
      await rejects(
        w.c,
        () => w.c.query("select public.activate_agreement_version($1,'Terms look incomplete here.')", [v]),
        ['23514'],
      );
    }));

  it('requires MFA for agreement administration and keeps reviewed terms immutable', () =>
    world(async (w) => {
      await w.as('reviewer', 'aal1');
      await rejects(w.c, async () => w.c.query('select public.agreement_admin_list()'), ['42501']);
      const v = await activeAgreement(w);
      await w.owner();
      await rejects(
        w.c,
        () => w.c.query('update public.partner_agreement_versions set fixed_fee_minor=1 where id=$1', [v]),
        ['42501'],
      );
    }));

  it('exposes only intake/partner flags publicly, never terms', () =>
    world(async (w) => {
      await activeAgreement(w);
      await w.as(null);
      const opts = (await w.c.query('select public.referral_options($1) o', [w.school.offering])).rows[0].o;
      expect(opts[0]).toEqual(expect.objectContaining({ periodId: w.school.period, partner: true }));
      expect(JSON.stringify(opts)).not.toMatch(/50000|fee/i);
      await rejects(w.c, async () => w.c.query('select * from public.partner_agreement_versions'), ['42501']);
    }));
});

describe('FR18 registered introduction and permission', () => {
  it('requires a verified email, consent and the required sharing set', () =>
    world(async (w) => {
      const l = await learner(w);
      await w.owner();
      await w.c.query('update auth.users set email_confirmed_at=null where id=$1', [w.id.family]);
      await rejects(w.c, async () => introduce(w, l), ['42501']);
      await w.owner();
      await w.c.query('update auth.users set email_confirmed_at=now() where id=$1', [w.id.family]);
      await w.as('family');
      const call = (fields: string[], adult: boolean, consent: string) =>
        w.c.query('select public.create_referral($1,$2,$3,$4,$5,null,$6,null,$7,$8,true,$9)', [
          crypto.randomUUID(),
          l,
          w.school.offering,
          w.school.period,
          'Fictional Parent',
          'email',
          fields,
          adult,
          consent,
        ]);
      await rejects(w.c, async () => call(REQUIRED_FIELDS, false, 'referral-sharing-2026-10-13'), ['23514']);
      await rejects(w.c, async () => call(REQUIRED_FIELDS, true, 'old-notice'), ['23514']);
      await rejects(w.c, async () => call(REQUIRED_FIELDS.slice(1), true, 'referral-sharing-2026-10-13'), [
        '23514',
      ]);
      await rejects(
        w.c,
        () => call([...REQUIRED_FIELDS, 'national_id'], true, 'referral-sharing-2026-10-13'),
        ['23514'],
      );
    }));

  it('records server-assigned origin, exact recipient and shared fields, and never stores the pass code', () =>
    world(async (w) => {
      const l = await learner(w);
      const r = await introduce(w, l, { phone: '+250 700 000 001' });
      expect(r.passCode).toMatch(/^SCR-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
      await w.owner();
      const row = (
        await w.c.query(
          'select origin,contact_email,shared_fields,pass_code_hash,institution_id from public.referrals where id=$1',
          [r.id],
        )
      ).rows[0];
      expect(row.origin).toBe('scour_registered');
      expect(row.contact_email).toMatch(/^family-/);
      expect(row.shared_fields).toContain('contact_phone');
      expect(row.pass_code_hash).not.toContain(r.passCode!.slice(4, 8));
      const ev = (
        await w.c.query(
          "select detail from public.referral_events where referral_id=$1 and event='registered'",
          [r.id],
        )
      ).rows[0].detail;
      expect(ev.recipientInstitutionId).toBe(w.school.institution);
      // Origin has no caller-supplied path: the column only accepts the server value.
      await rejects(
        w.c,
        () => w.c.query("update public.referrals set origin='school_website' where id=$1", [r.id]),
        ['23514'],
      );
    }));
});

describe('FR19 attribution and duplicates', () => {
  it('replays a retry as one referral and rejects a reused key with different details', () =>
    world(async (w) => {
      const l = await learner(w);
      const key = crypto.randomUUID();
      const first = await introduce(w, l, { key });
      const retry = await introduce(w, l, { key });
      expect(retry).toEqual(expect.objectContaining({ id: first.id, replayed: true }));
      expect(retry.passCode).toBeUndefined();
      await rejects(w.c, async () => introduce(w, l, { key, phone: '+250 700 000 002' }), ['23505']);
      await rejects(w.c, async () => introduce(w, l), ['23505']);
      await w.owner();
      expect(
        (await w.c.query('select count(*)::int n from public.referrals where learner_id=$1', [l])).rows[0].n,
      ).toBe(1);
    }));

  it('keeps siblings with one guardian contact distinct', () =>
    world(async (w) => {
      const a = await introduce(w, await learner(w, 'family', 'Aline'));
      const b = await introduce(w, await learner(w, 'family', 'Bruno'));
      expect(a.id).not.toBe(b.id);
    }));

  it('records disputes and overdue acknowledgment explicitly; silence is never acceptance', () =>
    world(async (w) => {
      await activeAgreement(w);
      const r = await introduce(w, await learner(w));
      await w.owner();
      await w.c.query(
        "update public.referrals set acknowledgment_due_at=now()-interval '1 day' where id=$1",
        [r.id],
      );
      await w.as('reviewer', 'aal2');
      const swept = (await w.c.query('select public.sweep_referral_deadlines() s')).rows[0].s;
      expect(swept.acknowledgmentOverdue).toBeGreaterThanOrEqual(1);
      await w.owner();
      expect(
        (await w.c.query('select attribution_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('acknowledgment_overdue');
      await w.as('admissions');
      await w.c.query(
        "select public.acknowledge_referral($1,$2,'dispute_preexisting','Applicant was already in our register on 1 Sep.')",
        [r.id, await version(w, r.id)],
      );
      await w.owner();
      const events = (
        await w.c.query('select event,detail from public.referral_events where referral_id=$1 order by id', [
          r.id,
        ])
      ).rows;
      expect(events.map((e) => e.event)).toEqual(
        expect.arrayContaining(['acknowledgment_overdue', 'disputed_preexisting']),
      );
      expect(events.find((e) => e.event === 'disputed_preexisting')!.detail.afterDeadline).toBe(true);
    }));

  it('marks an unreported introduction past its window as attribution expired', () =>
    world(async (w) => {
      await activeAgreement(w);
      const r = await introduce(w, await learner(w));
      await w.owner();
      await w.c.query('update public.referrals set attribution_expires_on=current_date-2 where id=$1', [
        r.id,
      ]);
      await w.as('reviewer', 'aal2');
      await w.c.query('select public.sweep_referral_deadlines()');
      await w.owner();
      expect(
        (await w.c.query('select attribution_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('attribution_expired');
    }));

  it('detects stale versions instead of overwriting', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await w.as('admissions');
      await w.c.query("select public.acknowledge_referral($1,$2,'accept',null)", [r.id, r.version]);
      await rejects(
        w.c,
        () => w.c.query("select public.record_referral_progress($1,$2,'visited',null)", [r.id, r.version]),
        ['40001'],
      );
    }));
});

describe('FR20 progress and participant access', () => {
  it('never turns a visit or offer into enrolment', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await w.as('admissions');
      for (const p of ['visited', 'applied', 'offered'])
        await w.c.query('select public.record_referral_progress($1,$2,$3,null)', [
          r.id,
          await version(w, r.id),
          p,
        ]);
      await w.as('admissions');
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.record_referral_progress($1,$2,'enrolled',null)", [
            r.id,
            await version(w, r.id),
          ]),
        ['23514'],
      );
      await w.owner();
      expect(
        (await w.c.query('select enrolment_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('not_reported');
    }));

  it('lets only the school in scope resolve a pass code; others learn nothing', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await w.as('admissions');
      expect(
        (await w.c.query('select public.lookup_referral_pass($1,$2) id', [w.school.institution, r.passCode]))
          .rows[0].id,
      ).toBe(r.id);
      await w.as('otherSchool');
      expect(
        (
          await w.c.query('select public.lookup_referral_pass($1,$2) id', [
            w.otherSchool.institution,
            r.passCode,
          ])
        ).rows[0].id,
      ).toBeNull();
      await rejects(
        w.c,
        () => w.c.query('select public.lookup_referral_pass($1,$2)', [w.school.institution, r.passCode]),
        ['42501'],
      );
      await w.as('otherFamily');
      await rejects(
        w.c,
        () => w.c.query('select public.lookup_referral_pass($1,$2)', [w.school.institution, r.passCode]),
        ['42501'],
      );
      await w.as(null);
      await rejects(
        w.c,
        () => w.c.query('select public.lookup_referral_pass($1,$2)', [w.school.institution, r.passCode]),
        ['42501'],
      );
    }));

  it('shows pending delivery when the school has no admissions recipient', () =>
    world(async (w) => {
      await w.owner();
      await w.c.query("update public.school_memberships set permissions=array['billing'] where user_id=$1", [
        w.id.admissions,
      ]);
      const r = await introduce(w, await learner(w));
      await w.owner();
      expect(
        (await w.c.query('select delivery_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('pending_no_recipient');
      await w.c.query(
        "update public.school_memberships set permissions=array['admissions'] where user_id=$1",
        [w.id.admissions],
      );
      expect(
        (await w.c.query('select delivery_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('delivered_to_dashboard');
      const outbox = (
        await w.c.query('select status from scour_private.notification_outbox where entity_id=$1', [r.id])
      ).rows;
      expect(outbox).toEqual([{ status: 'held_delivery_disabled' }]);
    }));

  it('rotates a lost pass only for the family, invalidating the old code', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await w.as('otherFamily');
      await rejects(w.c, async () => w.c.query('select public.rotate_referral_pass($1)', [r.id]), ['42501']);
      await w.as('family');
      const fresh = (await w.c.query('select public.rotate_referral_pass($1) c', [r.id])).rows[0].c;
      await w.as('admissions');
      expect(
        (await w.c.query('select public.lookup_referral_pass($1,$2) id', [w.school.institution, r.passCode]))
          .rows[0].id,
      ).toBeNull();
      expect(
        (await w.c.query('select public.lookup_referral_pass($1,$2) id', [w.school.institution, fresh]))
          .rows[0].id,
      ).toBe(r.id);
    }));
});

describe('FR21 enrolment verification and disputes', () => {
  it('keeps a missing family response unconfirmed and blocks approval', () =>
    world(async (w) => {
      await activeAgreement(w);
      const r = await introduce(w, await learner(w));
      await toReportedEnrolment(w, r.id);
      await w.as('reviewer', 'aal2');
      await rejects(
        w.c,
        async () =>
          w.c.query(
            "select public.review_enrolment($1,$2,'confirmed_eligible','Evidence checked by reviewer.')",
            [r.id, await version(w, r.id)],
          ),
        ['23514'],
      );
    }));

  it('sends conflicting statements to dispute and blocks approval', () =>
    world(async (w) => {
      await activeAgreement(w);
      const r = await introduce(w, await learner(w));
      await toReportedEnrolment(w, r.id);
      await w.as('family');
      await w.c.query("select public.submit_family_statement($1,$2,'did_not_enrol',null)", [
        r.id,
        await version(w, r.id),
      ]);
      await w.owner();
      expect(
        (await w.c.query('select enrolment_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('disputed');
      await w.as('reviewer', 'aal2');
      await rejects(
        w.c,
        async () =>
          w.c.query(
            "select public.review_enrolment($1,$2,'confirmed_eligible','Evidence checked by reviewer.')",
            [r.id, await version(w, r.id)],
          ),
        ['23514'],
      );
    }));

  it('never lets a school submit the family statement', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await toReportedEnrolment(w, r.id);
      await w.as('admissions');
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.submit_family_statement($1,$2,'confirmed',null)", [
            r.id,
            await version(w, r.id),
          ]),
        ['42501'],
      );
      await rejects(
        w.c,
        async () =>
          w.c.query(
            "select public.record_assisted_statement($1,$2,'confirmed','Called the parent by phone today.')",
            [r.id, await version(w, r.id)],
          ),
        ['42501'],
      );
    }));

  it('approves only with attribution, school evidence and family confirmation; staff in the school cannot review', () =>
    world(async (w) => {
      await activeAgreement(w);
      const r = await introduce(w, await learner(w));
      await toReportedEnrolment(w, r.id);
      await w.as('family');
      await w.c.query("select public.submit_family_statement($1,$2,'confirmed',null)", [
        r.id,
        await version(w, r.id),
      ]);
      await w.owner();
      await w.c.query(
        "insert into public.school_memberships(user_id,institution_id,approved_by,permissions) values($1,$2,$3,array['profile'])",
        [w.id.secondReviewer, w.school.institution, w.id.catalogueReviewer],
      );
      await w.as('secondReviewer', 'aal2');
      await rejects(
        w.c,
        async () =>
          w.c.query(
            "select public.review_enrolment($1,$2,'confirmed_eligible','Evidence checked by reviewer.')",
            [r.id, await version(w, r.id)],
          ),
        ['42501'],
      );
      await w.as('reviewer', 'aal2');
      await w.c.query(
        "select public.review_enrolment($1,$2,'confirmed_eligible','Register entry and family confirmation agree.')",
        [r.id, await version(w, r.id)],
      );
      await w.owner();
      expect(
        (await w.c.query('select enrolment_status s from public.referrals where id=$1', [r.id])).rows[0].s,
      ).toBe('confirmed_eligible');
    }));
});

describe('FR24 privacy and scoped access', () => {
  it('denies direct table access and cross-family/cross-school reads', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      for (const who of ['family', 'admissions', null] as const) {
        await w.as(who);
        await rejects(w.c, async () => w.c.query('select * from public.referrals'), ['42501']);
      }
      for (const who of ['otherFamily', 'otherSchool', 'teacher', 'finance'] as const) {
        await w.as(who, 'aal2');
        await rejects(w.c, async () => detail(w, r.id), ['42501']);
      }
      await w.as(null);
      await rejects(w.c, async () => detail(w, r.id), ['42501']);
      await w.as('admissions');
      expect((await detail(w, r.id)).viewer).toBe('school');
    }));

  it('withholds unshared fields and loses access when admissions permission is removed', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await w.as('admissions');
      expect((await detail(w, r.id)).contact.phone).toBeNull();
      await w.owner();
      await w.c.query('update public.school_memberships set revoked_at=now() where user_id=$1', [
        w.id.admissions,
      ]);
      await w.as('admissions');
      await rejects(w.c, async () => detail(w, r.id), ['42501']);
      await rejects(
        w.c,
        async () => w.c.query('select public.school_referral_queue($1)', [w.school.institution]),
        ['42501'],
      );
    }));

  it('erases contact details while keeping the minimal record', () =>
    world(async (w) => {
      const r = await introduce(w, await learner(w));
      await w.as('reviewer', 'aal2');
      await w.c.query(
        "select public.erase_referral_personal_data($1,'Family requested erasure (synthetic).')",
        [r.id],
      );
      await w.owner();
      const row = (
        await w.c.query('select contact_name,contact_email,erased_at from public.referrals where id=$1', [
          r.id,
        ])
      ).rows[0];
      expect(row.contact_name).toBeNull();
      expect(row.contact_email).toBeNull();
      expect(row.erased_at).not.toBeNull();
    }));
});
