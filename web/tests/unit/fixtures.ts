// Builders for catalogue records in rule tests. Defaults describe a fully evidenced Kigali secondary day school.
import type { Evidence, FeeItem, OfferingRecord } from '@/domain/catalogue';
import { emptyNeeds, type CanonicalNeeds } from '@/domain/needs';

export const ON = '2026-10-07';
let seq = 0;
const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

export function evidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: id(),
    summary: 'Test evidence',
    observedOn: '2026-09-01',
    reviewedOn: '2026-09-02',
    effectiveFrom: '2026-09-01',
    effectiveTo: '2027-07-31',
    reviewDueOn: '2027-01-31',
    source: {
      id: id(),
      kind: 'synthetic_fixture',
      title: 'Test',
      publisher: null,
      rightsStatus: 'synthetic',
    },
    ...overrides,
  };
}

export function fee(overrides: Partial<FeeItem> = {}): FeeItem {
  return {
    id: id(),
    category: 'tuition',
    label: 'Tuition',
    compulsory: true,
    amountMinor: '200000',
    currency: 'RWF',
    currencyExponent: 0,
    recurrence: 'per_term',
    status: 'supported',
    note: null,
    evidence: evidence(),
    ...overrides,
  };
}

type RecordOverrides = Partial<Omit<OfferingRecord, 'institution' | 'campus' | 'period'>> & {
  institution?: Partial<OfferingRecord['institution']>;
  campus?: Partial<OfferingRecord['campus']>;
  period?: Partial<NonNullable<OfferingRecord['period']>> | null;
  fees?: FeeItem[];
};

export function record(o: RecordOverrides = {}): OfferingRecord {
  const { institution, campus, period, fees, ...rest } = o;
  return {
    offeringId: id(),
    offeringVersion: 1,
    environment: 'synthetic',
    essentialFacts: (['level', 'mode', 'language', 'programme'] as const).map((criterion) => ({
      criterion,
      status: 'supported' as const,
      evidence: evidence(),
    })),
    level: 'secondary',
    programmeName: 'General secondary',
    gradeRange: 'S1–S6',
    curriculum: null,
    mode: 'day',
    teachingLanguages: ['en', 'rw'],
    entryRequirements: [],
    supportFacts: [],
    ...rest,
    institution: {
      id: id(),
      slug: 'test-school',
      name: 'Test School',
      type: 'private',
      description: null,
      version: 1,
      identityEvidence: evidence(),
      ...institution,
    },
    campus: {
      id: id(),
      name: 'Main campus',
      addressText: null,
      locationStatus: 'supported',
      area: {
        id: 'kigali/gasabo',
        name: 'Gasabo',
        kind: 'district',
        parent: { id: 'kigali', name: 'Kigali City' },
      },
      locationEvidence: evidence(),
      contacts: [],
      ...campus,
    },
    period:
      period === null
        ? null
        : {
            id: id(),
            label: '2026–2027 academic year',
            startsOn: '2026-09-01',
            endsOn: '2027-07-31',
            isCurrent: true,
            feeScheduleStatus: 'supported',
            feeScheduleEvidence: evidence(),
            feeItems: fees ?? [
              fee(),
              fee({ category: 'required_charges', label: 'Other required charges', amountMinor: '50000' }),
            ],
            ...period,
          },
  };
}

export function needs(overrides: Partial<CanonicalNeeds> = {}): CanonicalNeeds {
  return {
    ...emptyNeeds(1),
    level: 'secondary',
    area: { kind: 'area', areaId: 'kigali' },
    budget: { kind: 'limit', amount: '250000', currency: 'RWF', period: 'per_term' },
    mode: 'day',
    ...overrides,
  };
}
