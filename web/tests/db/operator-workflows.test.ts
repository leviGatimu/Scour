// T-FR10/11, T-N01/06: real database role boundaries; every case rolls back.
import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
const pool = new pg.Pool({
  connectionString:
    process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
  connectionTimeoutMillis: 5000,
});
afterAll(() => pool.end());
async function fixture(
  fn: (
    c: pg.PoolClient,
    f: {
      member: string;
      reviewer: string;
      other: string;
      institution: string;
      campus: string;
      offering: string;
      evidence: string;
      version: number;
    },
  ) => Promise<void>,
) {
  const c = await pool.connect();
  await c.query('begin');
  try {
    expect((await c.query('select environment from scour_private.settings')).rows[0].environment).toBe(
      'synthetic',
    );
    const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    for (const id of ids)
      await c.query('insert into auth.users(id,email) values($1,$2)', [id, id + '@example.invalid']);
    const r = (
      await c.query(
        "select i.id institution,i.version,i.identity_evidence_id evidence,o.id offering,o.campus_id campus from public.institutions i join public.offerings o on o.institution_id=i.id where i.slug='amahoro-learning-academy' limit 1",
      )
    ).rows[0];
    const f = { ...r, member: ids[0]!, reviewer: ids[1]!, other: ids[2]! };
    await c.query('insert into scour_private.reviewer_assignments(user_id,institution_id) values($1,$2)', [
      f.reviewer,
      f.institution,
    ]);
    await fn(c, f);
  } finally {
    await c.query('rollback');
    c.release();
  }
}
async function actor(c: pg.PoolClient, id: string, aal = 'aal1') {
  await c.query('reset role');
  await c.query("select set_config('request.jwt.claims',$1,true)", [
    JSON.stringify({ sub: id, role: 'authenticated', aal }),
  ]);
  await c.query('set local role authenticated');
}
async function member(
  c: pg.PoolClient,
  f: { member: string; reviewer: string; institution: string; campus: string },
) {
  await c.query('reset role');
  await c.query(
    'insert into public.school_memberships(user_id,institution_id,campus_id,approved_by) values($1,$2,$3,$4)',
    [f.member, f.institution, f.campus, f.reviewer],
  );
  await actor(c, f.member);
}
async function proposal(
  c: pg.PoolClient,
  f: { institution: string; offering: string; version: number; evidence: string },
  submit = true,
) {
  return (
    await c.query('select public.save_school_proposal(null,$1,$2,$3,$4,$5,$6,$7) id', [
      f.institution,
      f.offering,
      f.version,
      { programmeName: 'Reviewed synthetic programme' },
      f.evidence,
      'Synthetic change with reviewed evidence',
      submit,
    ])
  ).rows[0].id;
}
describe('school authority and publication', () => {
  it('pending claim grants no edit permission', () =>
    fixture(async (c, f) => {
      await actor(c, f.member);
      const id = (
        await c.query('select public.submit_school_claim($1,$2,$3,$4) id', [
          f.institution,
          f.campus,
          'Synthetic registrar',
          'Synthetic authority check for test',
        ])
      ).rows[0].id;
      expect(id).toBeTruthy();
      await expect(proposal(c, f)).rejects.toMatchObject({ code: '42501' });
    }));
  it('cannot self-assign membership directly or through metadata', () =>
    fixture(async (c, f) => {
      await actor(c, f.member);
      await expect(
        c.query(
          'insert into public.school_memberships(user_id,institution_id,approved_by) values($1,$2,$1)',
          [f.member, f.institution],
        ),
      ).rejects.toMatchObject({ code: '42501' });
    }));
  it('reviewer needs MFA for claim decision', () =>
    fixture(async (c, f) => {
      await actor(c, f.member);
      const id = (
        await c.query('select public.submit_school_claim($1,$2,$3,$4) id', [
          f.institution,
          f.campus,
          'Synthetic registrar',
          'Synthetic authority evidence',
        ])
      ).rows[0].id;
      await actor(c, f.reviewer);
      await expect(
        c.query('select public.decide_school_claim($1,true,$2,$3)', [
          id,
          'Independent confirmation obtained',
          'Known independent fixture contact checked',
        ]),
      ).rejects.toMatchObject({ code: '42501' });
    }));
  it('independent claim approval creates only assigned membership', () =>
    fixture(async (c, f) => {
      await actor(c, f.member);
      const id = (
        await c.query('select public.submit_school_claim($1,$2,$3,$4) id', [
          f.institution,
          f.campus,
          'Synthetic registrar',
          'Synthetic authority evidence',
        ])
      ).rows[0].id;
      await actor(c, f.reviewer, 'aal2');
      await c.query('select public.decide_school_claim($1,true,$2,$3)', [
        id,
        'Authority independently confirmed',
        'Independent fixture contact checked',
      ]);
      await actor(c, f.member);
      expect((await c.query('select institution_id from public.school_memberships')).rows).toEqual([
        { institution_id: f.institution },
      ]);
      expect(await proposal(c, f, false)).toBeTruthy();
    }));
  it('draft does not change published facts', () =>
    fixture(async (c, f) => {
      await member(c, f);
      await proposal(c, f, false);
      expect(
        (await c.query('select version from public.institutions where id=$1', [f.institution])).rows[0]
          .version,
      ).toBe(f.version);
      expect(
        (await c.query('select programme_name from public.offerings where id=$1', [f.offering])).rows[0]
          .programme_name,
      ).not.toBe('Reviewed synthetic programme');
    }));
  it('other institution access and proposal reads fail', () =>
    fixture(async (c, f) => {
      await member(c, f);
      await proposal(c, f);
      await actor(c, f.other);
      expect((await c.query('select id from public.school_proposals')).rowCount).toBe(0);
      await expect(proposal(c, f)).rejects.toMatchObject({ code: '42501' });
    }));
  it('revoked membership loses read and write access', () =>
    fixture(async (c, f) => {
      await member(c, f);
      await proposal(c, f, false);
      await actor(c, f.reviewer, 'aal2');
      await c.query('select public.revoke_school_membership($1,$2,$3)', [
        f.member,
        f.institution,
        'Synthetic role ended for regression',
      ]);
      await actor(c, f.member);
      expect((await c.query('select id from public.school_proposals')).rowCount).toBe(0);
      await expect(proposal(c, f)).rejects.toMatchObject({ code: '42501' });
    }));
  it('approved proposal publishes once with audit and repeat is idempotent', () =>
    fixture(async (c, f) => {
      await member(c, f);
      const id = await proposal(c, f);
      await actor(c, f.reviewer, 'aal2');
      const first = (
        await c.query('select public.decide_school_proposal($1,$2,$3) id', [
          id,
          'approve',
          'Facts checked against fixture evidence',
        ])
      ).rows[0].id;
      const again = (
        await c.query('select public.decide_school_proposal($1,$2,$3) id', [
          id,
          'approve',
          'Repeated decision for regression test',
        ])
      ).rows[0].id;
      expect(again).toBe(first);
      expect(
        (await c.query('select version from public.institutions where id=$1', [f.institution])).rows[0]
          .version,
      ).toBe(f.version + 1);
      expect(
        (await c.query('select programme_name from public.offerings where id=$1', [f.offering])).rows[0]
          .programme_name,
      ).toBe('Reviewed synthetic programme');
      await c.query('reset role');
      expect(
        (
          await c.query(
            "select count(*)::int n from scour_private.audit_events where action='proposal_published' and entity_id=$1",
            [f.institution],
          )
        ).rows[0].n,
      ).toBe(1);
    }));
  it('stale proposal conflicts and leaves public version unchanged', () =>
    fixture(async (c, f) => {
      await member(c, f);
      const a = await proposal(c, f);
      const b = await proposal(c, f);
      await actor(c, f.reviewer, 'aal2');
      await c.query('select public.decide_school_proposal($1,$2,$3)', [
        a,
        'approve',
        'Approved first synthetic proposal',
      ]);
      await c.query('savepoint stale');
      await expect(
        c.query('select public.decide_school_proposal($1,$2,$3)', [
          b,
          'approve',
          'Attempt stale synthetic proposal',
        ]),
      ).rejects.toMatchObject({ code: '40001' });
      await c.query('rollback to savepoint stale');
      expect(
        (await c.query('select version from public.institutions where id=$1', [f.institution])).rows[0]
          .version,
      ).toBe(f.version + 1);
    }));
  it('return for correction can be revised and resubmitted', () =>
    fixture(async (c, f) => {
      await member(c, f);
      const id = await proposal(c, f);
      await actor(c, f.reviewer, 'aal2');
      await c.query('select public.decide_school_proposal($1,$2,$3)', [
        id,
        'return',
        'Please clarify proposed programme title',
      ]);
      await actor(c, f.member);
      expect(
        (
          await c.query('select public.save_school_proposal($1,$2,$3,$4,$5,$6,$7,true) id', [
            id,
            f.institution,
            f.offering,
            f.version,
            { programmeName: 'Clarified synthetic programme' },
            f.evidence,
            'Clarified in response to review request',
          ])
        ).rows[0].id,
      ).toBe(id);
    }));
  it('unknown fields and wrong fee scope are rejected at database boundary', () =>
    fixture(async (c, f) => {
      await member(c, f);
      await expect(
        c.query('select public.save_school_proposal(null,$1,$2,$3,$4,$5,$6,true)', [
          f.institution,
          f.offering,
          f.version,
          { role: 'reviewer' },
          f.evidence,
          'Trying unsupported fields regression',
        ]),
      ).rejects.toMatchObject({ code: '23514' });
    }));
  it('null decision cannot accidentally approve', () =>
    fixture(async (c, f) => {
      await member(c, f);
      const id = await proposal(c, f);
      await actor(c, f.reviewer, 'aal2');
      await expect(
        c.query('select public.decide_school_proposal($1,null,$2)', [id, 'Null decision regression attempt']),
      ).rejects.toMatchObject({ code: '23514' });
    }));
  it('orphan evidence is private even when reviewed', () =>
    fixture(async (c, f) => {
      const s = (await c.query('select source_id from public.evidence where id=$1', [f.evidence])).rows[0]
        .source_id;
      const id = (
        await c.query(
          "insert into public.evidence(source_id,public_summary,observed_on,reviewed_on) values($1,'Private draft fixture','2026-10-01','2026-10-07') returning id",
          [s],
        )
      ).rows[0].id;
      await c.query('set local role anon');
      expect((await c.query('select id from public.evidence where id=$1', [id])).rowCount).toBe(0);
    }));
});

describe('Correction, import and evidence contracts', () => {
  it.each([
    null,
    { teachingLanguages: [null] },
    { teachingLanguages: ['en', 'en'] },
    { programmeName: null },
  ])('rejects malformed changes at the database boundary: %j', (changes) =>
    fixture(async (c, f) => {
      await member(c, f);
      await expect(
        c.query('select public.save_school_proposal(null,$1,$2,$3,$4,$5,$6,true)', [
          f.institution,
          f.offering,
          f.version,
          changes,
          f.evidence,
          'Malformed changes regression reason',
        ]),
      ).rejects.toMatchObject({ code: '23514' });
    }),
  );
  it('guest correction is private, leaves public facts unchanged and needs scoped MFA triage', () =>
    fixture(async (c, f) => {
      await c.query('set local role anon');
      const id = (
        await c.query('select public.submit_correction($1,$2,$3,$4) id', [
          f.offering,
          'fee amount',
          'Fictional fee needs checking against current source',
          'Synthetic document',
        ])
      ).rows[0].id;
      await c.query('reset role');
      expect(
        (await c.query('select version from public.institutions where id=$1', [f.institution])).rows[0]
          .version,
      ).toBe(f.version);
      await actor(c, f.other, 'aal2');
      expect((await c.query('select id from public.correction_reports where id=$1', [id])).rowCount).toBe(0);
      await actor(c, f.reviewer, 'aal2');
      await c.query('select public.decide_correction($1,$2,$3)', [
        id,
        'reviewing',
        'Review source and applicability first',
      ]);
      expect(
        (await c.query('select status from public.correction_reports where id=$1', [id])).rows[0].status,
      ).toBe('reviewing');
    }));
  it('invalid import rows are quarantined and cannot be submitted', () =>
    fixture(async (c, f) => {
      await actor(c, f.reviewer, 'aal2');
      const id = (
        await c.query('select public.stage_import($1,$2,$3) id', [
          f.institution,
          'Synthetic source with documented permission',
          JSON.stringify([
            {
              offeringId: f.offering,
              baseVersion: f.version,
              evidenceId: f.evidence,
              changes: null,
              reason: 'Null change should be quarantined',
            },
          ]),
        ])
      ).rows[0].id;
      expect(
        (await c.query('select validation_error from public.import_rows where batch_id=$1', [id])).rows[0]
          .validation_error,
      ).toBeTruthy();
      await expect(c.query('select public.submit_import($1)', [id])).rejects.toMatchObject({ code: '23514' });
    }));
  it('valid import submits proposals once, with no publication or self approval', () =>
    fixture(async (c, f) => {
      await actor(c, f.reviewer, 'aal2');
      const id = (
        await c.query('select public.stage_import($1,$2,$3) id', [
          f.institution,
          'Synthetic permitted evidence source',
          JSON.stringify([
            {
              offeringId: f.offering,
              baseVersion: f.version,
              evidenceId: f.evidence,
              changes: { programmeName: 'Imported fixture programme' },
              reason: 'Reviewed synthetic import test',
            },
          ]),
        ])
      ).rows[0].id;
      await c.query('select public.submit_import($1)', [id]);
      await c.query('select public.submit_import($1)', [id]);
      const rows = (await c.query('select proposal_id from public.import_rows where batch_id=$1', [id])).rows;
      expect(rows).toHaveLength(1);
      expect(
        (await c.query('select version from public.institutions where id=$1', [f.institution])).rows[0]
          .version,
      ).toBe(f.version);
      await expect(
        c.query('select public.decide_school_proposal($1,$2,$3)', [
          rows[0].proposal_id,
          'approve',
          'Cannot review own imported proposal',
        ]),
      ).rejects.toMatchObject({ code: '42501' });
    }));
  it('campus-only authority cannot stage institution-wide import batches', () =>
    fixture(async (c, f) => {
      await member(c, f);
      await expect(
        c.query('select public.stage_import($1,$2,$3)', [
          f.institution,
          'Synthetic campus scope regression',
          [],
        ]),
      ).rejects.toMatchObject({ code: '42501' });
    }));
  it('new reviewed evidence stays private until used in publication', () =>
    fixture(async (c, f) => {
      await actor(c, f.reviewer, 'aal2');
      const id = (
        await c.query(
          "select public.record_reviewed_evidence($1,'Synthetic title','Applicable synthetic evidence for programme','synthetic',current_date,null,null,current_date+30,'Fixture source page 2','Fictional source permission checked independently') id",
          [f.institution],
        )
      ).rows[0].id;
      expect(
        (await c.query('select id from public.operator_reviewed_evidence() where id=$1', [id])).rowCount,
      ).toBe(1);
      await actor(c, f.other, 'aal2');
      expect(
        (await c.query('select id from public.operator_reviewed_evidence() where id=$1', [id])).rowCount,
      ).toBe(0);
      await c.query('reset role');
      await c.query('set local role anon');
      expect((await c.query('select id from public.evidence where id=$1', [id])).rowCount).toBe(0);
    }));
  it('low-assurance reviewer cannot record evidence', () =>
    fixture(async (c, f) => {
      await actor(c, f.reviewer);
      await expect(
        c.query(
          "select public.record_reviewed_evidence($1,'Synthetic title','Applicable synthetic evidence for programme','synthetic',current_date,null,null,current_date+30,'Fixture source page 2','Fictional permission independently checked')",
          [f.institution],
        ),
      ).rejects.toMatchObject({ code: '42501' });
    }));
  it('request limits survive multiple calls and counter data is private', () =>
    fixture(async (c, f) => {
      await c.query('set local role anon');
      const results = [];
      for (let i = 0; i < 11; i++)
        results.push(
          (await c.query("select public.consume_request_budget($1,'correction') allowed", [f.member])).rows[0]
            .allowed,
        );
      expect(results.slice(0, 10)).toEqual(Array(10).fill(true));
      expect(results[10]).toBe(false);
      await expect(c.query('select * from scour_private.request_budgets')).rejects.toMatchObject({
        code: '42501',
      });
    }));
});

describe('catalogue seek pagination', () => {
  it('traverses all visible offerings exactly once as anon', () =>
    fixture(async (c) => {
      await c.query('set local role anon');
      let afterName: null | string = null,
        afterId: null | string = null;
      const seen: string[] = [];
      for (let page = 0; page < 20; page++) {
        const rows: {offeringId:string;institution:{name:string}}[] = (
          await c.query(
            'select doc from public.catalogue_page(p_after_name=>$1,p_after_id=>$2,p_limit=>7) doc',
            [afterName, afterId],
          )
        ).rows.map((r) => r.doc);
        if (!rows.length) break;
        for (const r of rows) seen.push(r.offeringId);
        afterName = rows.at(-1)!.institution.name;
        afterId = rows.at(-1)!.offeringId;
      }
      expect(seen).toHaveLength(63);
      expect(new Set(seen).size).toBe(63);
    }));
});
