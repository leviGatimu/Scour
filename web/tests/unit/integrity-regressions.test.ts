import { describe, expect, it } from 'vitest';
import { evidence, fee, record, needs, ON } from './fixtures';
import { isEvidenceCurrent } from '@/domain/catalogue';
import { evaluateOffering, orderEvaluations } from '@/domain/matching/evaluate';
describe('current evidence and applicability', () => {
  it('unreviewed or restricted evidence cannot establish confirmation', () => {
    expect(isEvidenceCurrent(evidence({ reviewedOn: null }), ON)).toBe(false);
    const e = evidence();
    e.source.rightsStatus = 'restricted';
    expect(isEvidenceCurrent(e, ON)).toBe(false);
  });
  it('expired offering fees cannot prove a current over-budget failure', () => {
    const r = record({
      period: { isCurrent: false, startsOn: '2025-01-01', endsOn: '2025-12-31' },
      fees: [fee({ amountMinor: '999999' })],
    });
    expect(evaluateOffering(needs(), r, ON).group).toBe('needs_confirmation');
  });
  it('unconfirmed core offering facts cannot create a full confirmed fit', () => {
    const r = record();
    r.essentialFacts = [];
    expect(evaluateOffering(needs(), r, ON).group).toBe('needs_confirmation');
  });
  it('old teaching-language facts do not exclude or confirm', () => {
    const r = record();
    r.essentialFacts.find((f) => f.criterion === 'language')!.evidence = evidence({
      reviewDueOn: '2026-01-01',
    });
    expect(
      evaluateOffering(needs({ teachingLanguage: { value: 'fr', priority: 'essential' } }), r, ON).group,
    ).toBe('needs_confirmation');
  });
  it('mixed cost scopes have transitive deterministic ordering independent of input order', () => {
    const n = needs({ budget: { kind: 'any' } });
    const a = record({ institution: { name: 'Zeta' }, fees: [fee({ amountMinor: '1' })] });
    const b = record({ institution: { name: 'Alpha' }, fees: [fee({ amountMinor: '999' })] });
    const c = record({
      institution: { name: 'Mu' },
      fees: [fee({ amountMinor: '1', currency: 'USD', currencyExponent: 2 })],
    });
    const rows = [a, b, c].map((r) => evaluateOffering(n, r, ON));
    const expected = orderEvaluations('confirmed', rows).map((r) => r.record.offeringId);
    for (const items of [
      [rows[2]!, rows[0]!, rows[1]!],
      [rows[1]!, rows[2]!, rows[0]!],
    ])
      expect(orderEvaluations('confirmed', items).map((r) => r.record.offeringId)).toEqual(expected);
  });
});
