// Rule tests for deterministic matching. IDs refer to Acceptance and Traceability (T-FR*) and AI/Matching rules (BR*).
import { describe, expect, it } from 'vitest';
import { evaluateOffering, orderEvaluations } from '@/domain/matching/evaluate';
import { runSearch, validateNeeds } from '@/domain/matching/search';
import { formatMoney, parseMajorAmount } from '@/domain/money';
import { needsContentKey } from '@/domain/needs';
import { ON, evidence, fee, needs, record } from './fixtures';

const group = (n = needs(), r = record()) => evaluateOffering(n, r, ON).group;
const budgetOutcome = (n = needs(), r = record()) =>
  evaluateOffering(n, r, ON).constraints.find((c) => c.need === 'budget');

describe('BR06 total cost and budget boundaries (T-FR04)', () => {
  it('passes when the compulsory total exactly equals the budget', () => {
    const e = evaluateOffering(needs(), record(), ON); // 200,000 + 50,000 = 250,000
    expect(e.cost.complete).toBe(true);
    expect(formatMoney(e.cost.knownSubtotal)).toBe('250,000 RWF');
    expect(e.group).toBe('confirmed');
  });

  it('fails by one franc above the budget', () => {
    const r = record({ fees: [fee({ amountMinor: '250001' })] });
    expect(group(needs(), r)).toBe('excluded');
    expect(budgetOutcome(needs(), r)?.code).toBe('over_budget');
  });

  it('never treats a missing compulsory fee as zero', () => {
    const r = record({
      fees: [
        fee({ amountMinor: '100000' }),
        fee({
          category: 'required_charges',
          label: 'Other',
          amountMinor: null,
          status: 'unknown',
          evidence: null,
        }),
      ],
    });
    const e = evaluateOffering(needs(), r, ON);
    expect(e.cost.complete).toBe(false);
    expect(e.cost.gaps).toContain('amount_unknown');
    expect(e.group).toBe('needs_confirmation');
  });

  it('excludes when known compulsory charges alone exceed the budget, even with unknowns', () => {
    const r = record({
      fees: [
        fee({ amountMinor: '300000' }),
        fee({
          category: 'required_charges',
          label: 'Other',
          amountMinor: null,
          status: 'unknown',
          evidence: null,
        }),
      ],
    });
    expect(budgetOutcome(needs(), r)?.code).toBe('over_budget_known_part');
    expect(group(needs(), r)).toBe('excluded');
  });

  it('treats an evidenced zero as a real amount', () => {
    const r = record({
      fees: [
        fee({ amountMinor: '0' }),
        fee({ category: 'required_charges', label: 'Other', amountMinor: '40000' }),
      ],
    });
    const e = evaluateOffering(needs(), r, ON);
    expect(e.cost.complete).toBe(true);
    expect(formatMoney(e.cost.knownSubtotal)).toBe('40,000 RWF');
  });

  it('does not compare a term budget with an annual fee', () => {
    const r = record({ fees: [fee({ recurrence: 'per_year', amountMinor: '100000' })] });
    const e = evaluateOffering(needs(), r, ON);
    expect(e.cost.gaps).toContain('different_recurrence');
    expect(e.group).toBe('needs_confirmation');
  });

  it('does not add a compulsory one-off fee to a per-term total', () => {
    const r = record({
      fees: [
        fee({ amountMinor: '100000' }),
        fee({ category: 'registration', label: 'Registration', recurrence: 'once', amountMinor: '15000' }),
      ],
    });
    const e = evaluateOffering(needs(), r, ON);
    expect(formatMoney(e.cost.knownSubtotal)).toBe('100,000 RWF');
    expect(e.cost.gaps).toEqual(['different_recurrence']);
    expect(e.group).toBe('needs_confirmation');
  });

  it('does not convert currencies', () => {
    const r = record({ fees: [fee({ currency: 'USD', currencyExponent: 2, amountMinor: '180000' })] });
    expect(evaluateOffering(needs(), r, ON).cost.gaps).toContain('different_currency');
    expect(group(needs(), r)).toBe('needs_confirmation');
  });

  it('keeps optional costs out of the compulsory total', () => {
    const r = record({
      fees: [
        fee({ amountMinor: '250000' }),
        fee({ category: 'transport', label: 'Bus', compulsory: false, amountMinor: '60000' }),
      ],
    });
    const e = evaluateOffering(needs(), r, ON);
    expect(formatMoney(e.cost.knownSubtotal)).toBe('250,000 RWF');
    expect(e.cost.optional).toHaveLength(1);
    expect(e.group).toBe('confirmed');
  });

  it('treats stale, disputed and conflicting amounts as unconfirmed, not as exclusions', () => {
    for (const f of [
      fee({ amountMinor: '400000', evidence: evidence({ effectiveTo: '2026-07-31' }) }),
      fee({ amountMinor: '400000', status: 'disputed' }),
      fee({ amountMinor: null, status: 'conflicting' }),
    ]) {
      expect(group(needs(), record({ fees: [f] }))).toBe('needs_confirmation');
    }
  });

  it('requires the fee list itself to be confirmed complete', () => {
    const r = record({ period: { feeScheduleStatus: 'unknown', feeScheduleEvidence: null } });
    expect(evaluateOffering(needs(), r, ON).cost.gaps).toContain('fee_schedule_incomplete');
    expect(group(needs(), r)).toBe('needs_confirmation');
  });

  it('flags fees from an earlier period and offerings with no period', () => {
    expect(evaluateOffering(needs(), record({ period: { isCurrent: false } }), ON).cost.gaps).toContain(
      'period_not_current',
    );
    expect(evaluateOffering(needs(), record({ period: null }), ON).cost.gaps).toEqual([
      'no_applicable_period',
    ]);
  });

  it('uses exact arithmetic for large and fractional amounts', () => {
    expect(parseMajorAmount('0.1', 'USD', 2)?.amountMinor).toBe(10n);
    expect(parseMajorAmount('0.30', 'USD', 2)?.amountMinor).toBe(30n);
    expect(parseMajorAmount('1.005', 'USD', 2)).toBeNull();
    expect(parseMajorAmount('250000.5', 'RWF', 0)).toBeNull();
    expect(parseMajorAmount('999999999999999', 'RWF', 0)?.amountMinor).toBe(999999999999999n);
  });
});

describe('BR07 location', () => {
  it('confirms a district inside a requested province', () => {
    expect(group()).toBe('confirmed');
  });

  it('does not confirm an unknown campus location as a zero-distance match', () => {
    const r = record({ campus: { area: null, locationStatus: 'unknown', locationEvidence: null } });
    const c = evaluateOffering(needs(), r, ON).constraints.find((x) => x.need === 'area');
    expect(c?.code).toBe('location_unknown');
    expect(group(needs(), r)).toBe('needs_confirmation');
  });

  it('keeps a province-only location unconfirmed for a district request', () => {
    const r = record({
      campus: { area: { id: 'kigali', name: 'Kigali City', kind: 'province', parent: null } },
    });
    const n = needs({ area: { kind: 'area', areaId: 'kigali/gasabo' } });
    expect(evaluateOffering(n, r, ON).constraints.find((x) => x.need === 'area')?.code).toBe(
      'location_imprecise',
    );
    expect(group(n, r)).toBe('needs_confirmation');
  });

  it('excludes a known different area', () => {
    const r = record({
      campus: {
        area: {
          id: 'southern/huye',
          name: 'Huye',
          kind: 'district',
          parent: { id: 'southern', name: 'Southern Province' },
        },
      },
    });
    expect(group(needs(), r)).toBe('excluded');
  });
});

describe('BR02 essentials versus preferences', () => {
  it('excludes a known essential failure (mode)', () => {
    expect(group(needs(), record({ mode: 'boarding' }))).toBe('excluded');
  });

  it('accepts an offering that has both day and boarding places', () => {
    expect(group(needs(), record({ mode: 'day_and_boarding' }))).toBe('confirmed');
  });

  it('a failed preference never excludes', () => {
    const n = needs({ institutionTypes: { values: ['public'], priority: 'preference' } });
    const e = evaluateOffering(n, record(), ON);
    expect(e.constraints.find((c) => c.need === 'institutionType')?.outcome).toBe('not_met');
    expect(e.group).toBe('confirmed');
  });

  it('a failed essential type excludes', () => {
    expect(group(needs({ institutionTypes: { values: ['public'], priority: 'essential' } }), record())).toBe(
      'excluded',
    );
  });
});

describe('BR01/BR04 search states (T-FR03, T-FR14)', () => {
  it('asks for clarification instead of guessing missing essentials', () => {
    const out = runSearch(needs({ budget: null, mode: null }), [record()], ON);
    expect(out.status).toBe('needs_clarification');
    if (out.status === 'needs_clarification') expect(out.missing).toEqual(['budget', 'mode']);
  });

  it('requires explicit acknowledgement for the current needs version before a partial search', () => {
    const n = needs({ unsupportedNeeds: ['learning support for dyslexia'] });
    expect(runSearch(n, [record()], ON).status).toBe('needs_acknowledgement');
    const stale = runSearch({ ...n, needsVersion: 2, partialAcknowledgedForVersion: 1 }, [record()], ON);
    expect(stale.status).toBe('needs_acknowledgement');
    const ok = runSearch({ ...n, partialAcknowledgedForVersion: 1 }, [record()], ON);
    expect(ok.status).toBe('results');
    if (ok.status === 'results') {
      expect(ok.partial).toBe(true);
      expect(ok.unassessedNeeds).toEqual(['learning support for dyslexia']);
    }
  });

  it('distinguishes no coverage from no matching options', () => {
    expect(runSearch(needs(), [], ON).status).toBe('no_coverage');
    const none = runSearch(needs(), [record({ mode: 'boarding' })], ON);
    expect(none.status).toBe('results');
    if (none.status === 'results') {
      expect(none.counts.confirmed + none.counts.needsConfirmation).toBe(0);
      expect(none.groups.excluded.reasons).toEqual([{ code: 'mode_different', need: 'mode', count: 1 }]);
    }
  });

  it('never broadens the budget or area when nothing fits (BR10, T-FR08)', () => {
    const out = runSearch(needs(), [record({ fees: [fee({ amountMinor: '900000' })] })], ON);
    expect(out.needs.budget).toEqual(needs().budget);
    expect(out.needs.area).toEqual(needs().area);
  });
});

describe('BR09 neutral deterministic ordering (T-FR16)', () => {
  const a = record({ institution: { name: 'Beta' }, fees: [fee({ amountMinor: '150000' })] });
  const b = record({ institution: { name: 'Alpha' }, fees: [fee({ amountMinor: '150000' })] });
  const c = record({ institution: { name: 'Gamma' }, fees: [fee({ amountMinor: '100000' })] });

  it('orders confirmed fits by total, then name', () => {
    const ordered = orderEvaluations(
      'confirmed',
      [a, b, c].map((r) => evaluateOffering(needs(), r, ON)),
    );
    expect(ordered.map((e) => e.record.institution.name)).toEqual(['Gamma', 'Alpha', 'Beta']);
  });

  it('is independent of input order', () => {
    const one = runSearch(needs(), [a, b, c], ON);
    const two = runSearch(needs(), [c, a, b], ON);
    expect(JSON.stringify(one)).toBe(JSON.stringify(two));
  });

  it('ignores any extra payment or sponsorship data attached to a record', () => {
    const sponsored = { ...a, sponsored: true, paidPlacement: 1 } as typeof a;
    const ids = (rs: (typeof a)[]) =>
      runSearch(needs(), rs, ON).status === 'results'
        ? (
            runSearch(needs(), rs, ON) as Extract<ReturnType<typeof runSearch>, { status: 'results' }>
          ).groups.confirmed.map((r) => r.offeringId)
        : [];
    expect(ids([sponsored, b, c])).toEqual(ids([a, b, c]));
  });
});

describe('needs validation and versioning', () => {
  const areas = new Set(['kigali', 'kigali/gasabo']);
  it('rejects unknown areas and impossible currency precision', () => {
    const errors = validateNeeds(
      needs({
        area: { kind: 'area', areaId: 'nowhere' },
        budget: { kind: 'limit', amount: '1000.5', currency: 'RWF', period: 'per_term' },
      }),
      areas,
    );
    expect(errors.map((e) => e.field)).toEqual(['area', 'budget']);
  });

  it('detects real edits independent of version and acknowledgement', () => {
    expect(needsContentKey(needs())).toBe(
      needsContentKey({ ...needs(), needsVersion: 9, partialAcknowledgedForVersion: 9 }),
    );
    expect(needsContentKey(needs())).not.toBe(
      needsContentKey(needs({ area: { kind: 'area', areaId: 'kigali/gasabo' } })),
    );
  });
});
