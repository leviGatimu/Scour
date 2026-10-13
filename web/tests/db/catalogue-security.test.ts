// T-N01, T-N06, T-N08: prove access rules and integrity constraints by attempting the operations.
import { afterAll, describe, expect, it } from 'vitest';
import { asOwner, asRole, expectPgError, pool } from './helpers';

afterAll(() => pool.end());

const INSUFFICIENT = ['42501']; // insufficient_privilege
const CHECK = ['23514']; // check_violation
const FK = ['23503'];

describe('public reads (RLS)', () => {
  it('anon sees published institutions only — never withdrawn ones', async () => {
    const slugs = await asRole('anon', async (c) =>
      (await c.query<{ slug: string }>('select slug from public.institutions')).rows.map((r) => r.slug),
    );
    expect(slugs.length).toBe(61); // 62 fixtures minus 1 withdrawn
    expect(slugs).not.toContain('withdrawn-school-demo');
  });

  it('withdrawn institutions do not leak through child tables or the catalogue function', async () => {
    await asRole('anon', async (c) => {
      const viaFn = await c.query(
        `select doc from public.catalogue_offerings(p_institution_slug => 'withdrawn-school-demo') doc`,
      );
      expect(viaFn.rowCount).toBe(0);
      const owner = await asOwner(
        async (o) =>
          (await o.query(`select id from public.institutions where slug = 'withdrawn-school-demo'`)).rows[0]
            .id,
      );
      const campuses = await c.query('select id from public.campuses where institution_id = $1', [owner]);
      expect(campuses.rowCount).toBe(0);
      const offerings = await c.query('select id from public.offerings where institution_id = $1', [owner]);
      expect(offerings.rowCount).toBe(0);
    });
  });

  it('unreviewed contact routes are not public', async () => {
    const values = await asRole('anon', async (c) =>
      (await c.query<{ value: string }>('select value from public.contact_routes')).rows.map((r) => r.value),
    );
    expect(values).not.toContain('admissions@isano-primary-demo.example.invalid');
    expect(values).toContain('admissions@amahoro-learning-academy.example.invalid');
  });

  it('private evidence file locations and audit events are unreachable for anon and authenticated users', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      await asRole(role, async (c) => {
        await expectPgError(c.query('select * from scour_private.evidence_files'), INSUFFICIENT);
      });
      await asRole(role, async (c) => {
        await expectPgError(c.query('select * from scour_private.audit_events'), INSUFFICIENT);
      });
      await asRole(role, async (c) => {
        await expectPgError(c.query('select * from scour_private.settings'), INSUFFICIENT);
      });
    }
  });
});

describe('public writes are impossible', () => {
  const attempts: [string, string][] = [
    [
      'insert institution',
      `insert into public.institutions (environment, slug, name, institution_type) values ('synthetic','evil','Evil School','private')`,
    ],
    ['update fee', `update public.fee_items set amount_minor = 1`],
    ['delete offering', `delete from public.offerings`],
    ['update area', `update public.areas set name = 'x'`],
    [
      'insert publication',
      `insert into public.publications (institution_id, institution_version, snapshot, reason) select id, 99, '{}', 'x' from public.institutions limit 1`,
    ],
  ];
  for (const role of ['anon', 'authenticated'] as const) {
    for (const [name, sql] of attempts) {
      it(`${role} cannot ${name}`, async () => {
        await asRole(role, async (c) => {
          await expectPgError(c.query(sql), INSUFFICIENT);
        });
      });
    }
  }
});

describe('integrity constraints (N06)', () => {
  it('a supported fee needs an amount and evidence; unknown fees cannot carry an amount', async () => {
    await asOwner(async (c) => {
      const period = (await c.query('select id from public.offering_periods limit 1')).rows[0].id;
      await expectPgError(
        c.query(
          `insert into public.fee_items (offering_period_id, category, label, compulsory, amount_minor, currency, recurrence, fact_status) values ($1,'exam','Exam fee',true,null,'RWF','per_term','supported')`,
          [period],
        ),
        CHECK,
      );
    });
    await asOwner(async (c) => {
      const period = (await c.query('select id from public.offering_periods limit 1')).rows[0].id;
      await expectPgError(
        c.query(
          `insert into public.fee_items (offering_period_id, category, label, compulsory, amount_minor, currency, recurrence, fact_status) values ($1,'exam','Exam fee',true,0,'RWF','per_term','unknown')`,
          [period],
        ),
        CHECK,
      );
    });
  });

  it('rejects negative amounts and unknown currencies', async () => {
    await asOwner(async (c) => {
      const row = (
        await c.query('select id, evidence_id from public.fee_items where fact_status = $1 limit 1', [
          'supported',
        ])
      ).rows[0];
      await expectPgError(
        c.query('update public.fee_items set amount_minor = -1 where id = $1', [row.id]),
        CHECK,
      );
    });
    await asOwner(async (c) => {
      const row = (await c.query('select id from public.fee_items limit 1')).rows[0];
      await expectPgError(
        c.query(`update public.fee_items set currency = 'EUR' where id = $1`, [row.id]),
        FK,
      );
    });
  });

  it('an offering cannot point to a campus of a different institution', async () => {
    await asOwner(async (c) => {
      const [a, b] = (await c.query('select id, institution_id from public.campuses order by id limit 2'))
        .rows;
      await expectPgError(
        c.query(
          `insert into public.offerings (institution_id, campus_id, level, programme_name, mode) values ($1, $2, 'secondary', 'Mismatch', 'day')`,
          [b.institution_id, a.id],
        ),
        FK,
      );
    });
  });

  it('publication history and audit events are append-only, even for the owner', async () => {
    await asOwner(async (c) => {
      await expectPgError(c.query(`update public.publications set reason = 'rewritten'`), INSUFFICIENT);
    });
    await asOwner(async (c) => {
      await expectPgError(c.query(`delete from public.publications`), INSUFFICIENT);
    });
  });
});

describe('environment separation (N08)', () => {
  it('a synthetic database rejects production records', async () => {
    await asOwner(async (c) => {
      await expectPgError(
        c.query(
          `insert into public.institutions (environment, slug, name, institution_type) values ('production','real-school','Real School','private')`,
        ),
        CHECK,
      );
    });
  });

  // Each case runs in its own rolled-back transaction: a failed statement aborts the transaction it is in.
  const asProduction = <T>(fn: Parameters<typeof asOwner<T>>[0]) =>
    asOwner(async (c) => {
      await c.query(`update scour_private.settings set environment = 'production'`);
      return fn(c);
    });

  it('a production database rejects synthetic institutions', async () => {
    await asProduction(async (c) => {
      await expectPgError(
        c.query(
          `insert into public.institutions (environment, slug, name, institution_type) values ('synthetic','demo-x','Demo X','private')`,
        ),
        CHECK,
      );
    });
  });

  it('a production database rejects synthetic sources', async () => {
    await asProduction(async (c) => {
      await expectPgError(
        c.query(
          `insert into public.sources (environment, kind, title, rights_status, obtained_on) values ('synthetic','synthetic_fixture','x','synthetic','2026-10-01')`,
        ),
        CHECK,
      );
    });
  });

  it('existing synthetic rows stop being public as soon as the database is production', async () => {
    const n = await asProduction(async (c) => {
      await c.query('set local role anon');
      return (await c.query(`select count(*)::int as n from public.catalogue_offerings()`)).rows[0]
        .n as number;
    });
    expect(n).toBe(0);
  });
});

describe('catalogue read model', () => {
  it('returns 63 published offerings with versions, periods and string amounts', async () => {
    // 50 prototype profiles + 3 multi-campus offerings + 10 single-offering edge cases (withdrawn excluded).
    const docs = await asRole('anon', async (c) =>
      (
        await c.query(`select doc from public.catalogue_offerings(p_on => '2026-10-07', p_limit => 500) doc`)
      ).rows.map((r) => r.doc),
    );
    expect(docs.length).toBe(63);
    const amahoro = docs.find((d) => d.institution.slug === 'amahoro-learning-academy');
    expect(amahoro.offeringVersion).toBe(1);
    expect(amahoro.period.feeItems.map((f: { amountMinor: string }) => f.amountMinor).sort()).toEqual([
      '180000',
      '45000',
    ]);
    const stale = docs.find((d) => d.institution.slug === 'agaciro-secondary-demo');
    expect(stale.period.isCurrent).toBe(false);
  });

  it('bounds the limit at 500 rows', async () => {
    const n = await asRole(
      'anon',
      async (c) =>
        (await c.query(`select count(*)::int n from public.catalogue_offerings(p_limit => 100000)`)).rows[0]
          .n,
    );
    expect(n).toBeLessThanOrEqual(500);
  });
});
