// Generates supabase/seed/synthetic.sql from the prototype's 50 fictional profiles plus deliberate edge cases.
// Output is deterministic (stable UUIDs derived from fixture keys) so tests can reference records.
// Every record is environment 'synthetic'. Nothing here describes a real school.
//
// Run: node scripts/generate-synthetic-fixtures.ts
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const prototypeData = path.resolve(here, '../../Docs/03-Design/Prototype/data.js');
const outFile = path.resolve(here, '../supabase/seed/synthetic.sql');

export const FIXTURE_VERSION = 'synthetic-2026-10-07.1';

interface PrototypeSchool {
  id: number;
  slug: string;
  name: string;
  area: string;
  district: string;
  level: 'Nursery' | 'Primary' | 'Secondary' | 'TVET' | 'University';
  type: 'Public' | 'Private' | 'Government-aided' | 'International';
  mode: 'Day' | 'Boarding';
  tuition: number;
  required: number | null;
  period: 'term' | 'year';
  programme: string;
  language: string;
  grade: string;
}

function uuid(key: string): string {
  const h = createHash('sha1').update(`scour-synthetic:${key}`).digest('hex');
  // Version 5 style layout (name-based); deterministic and unique per key.
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

const q = (v: string | null | undefined): string => (v == null ? 'null' : `'${v.replace(/'/g, "''")}'`);
const n = (v: number | bigint | null | undefined): string => (v == null ? 'null' : String(v));

const DISTRICT_AREA: Record<string, string> = {
  Gasabo: 'kigali/gasabo',
  Kicukiro: 'kigali/kicukiro',
  Nyarugenge: 'kigali/nyarugenge',
  Kigali: 'kigali', // prototype records that only name the city: province-level precision
  Huye: 'southern/huye',
  Musanze: 'northern/musanze',
  Rubavu: 'western/rubavu',
  Rwamagana: 'eastern/rwamagana',
};
const LEVEL = {
  Nursery: 'nursery',
  Primary: 'primary',
  Secondary: 'secondary',
  TVET: 'tvet',
  University: 'university',
} as const;
const TYPE = {
  Public: 'public',
  Private: 'private',
  'Government-aided': 'government_aided',
  International: 'international',
} as const;
const MODE = { Day: 'day', Boarding: 'boarding' } as const;
const LANGS: Record<string, string[]> = {
  'English / Kinyarwanda': ['en', 'rw'],
  'English / French': ['en', 'fr'],
};

// Fictional academic period used across fixtures. "Current" relative to the October 2026 build date.
const PERIOD = { label: '2026–2027 academic year', startsOn: '2026-09-01', endsOn: '2027-07-31' };
const STALE_PERIOD = { label: '2025–2026 academic year', startsOn: '2025-09-01', endsOn: '2026-07-31' };

const SOURCE_ID = uuid('source:fixture-set');

interface FeeSpec {
  key: string;
  category: string;
  label: string;
  compulsory: boolean;
  amount: number | null;
  currency?: string;
  recurrence: 'per_term' | 'per_year' | 'once';
  status: 'supported' | 'unknown' | 'disputed' | 'conflicting' | 'not_applicable';
  note?: string;
  evidenceKey?: string;
}

interface OfferingSpec {
  key: string;
  level: string;
  programme: string;
  grade: string | null;
  mode: string;
  languages: string[];
  periodEvidenceKey?: string;
  period?: { label: string; startsOn: string; endsOn: string };
  feeScheduleStatus?: 'supported' | 'unknown';
  fees: FeeSpec[];
  entry?: { system: string; appliesTo: string; rule: string; status: 'supported' | 'unknown' }[];
  support?: { topic: string; detail: string; status: 'supported' | 'unknown' }[];
}

interface CampusSpec {
  key: string;
  name: string;
  areaId: string | null;
  address: string | null;
  contactReviewed: boolean;
  offerings: OfferingSpec[];
}

interface InstitutionSpec {
  key: string;
  slug: string;
  name: string;
  type: string;
  description: string;
  status?: 'published' | 'withdrawn';
  prototypeId?: number;
  campuses: CampusSpec[];
}

const recurrenceFor = (period: 'term' | 'year') => (period === 'term' ? 'per_term' : 'per_year');

function fromPrototype(s: PrototypeSchool): InstitutionSpec {
  const area = DISTRICT_AREA[s.district];
  if (!area) throw new Error(`Unmapped district ${s.district}`);
  const recurrence = recurrenceFor(s.period);
  const fees: FeeSpec[] = [
    {
      key: 'tuition',
      category: 'tuition',
      label: 'Tuition',
      compulsory: true,
      amount: s.tuition,
      recurrence,
      status: 'supported',
    },
    s.required == null
      ? {
          key: 'required',
          category: 'required_charges',
          label: 'Other required charges',
          compulsory: true,
          amount: null,
          recurrence,
          status: 'unknown',
          note: 'The school has not confirmed the amount of its other compulsory charges.',
        }
      : {
          key: 'required',
          category: 'required_charges',
          label: 'Other required charges',
          compulsory: true,
          amount: s.required,
          recurrence,
          status: 'supported',
        },
  ];
  return {
    key: `p${s.id}`,
    slug: s.slug,
    name: s.name,
    type: TYPE[s.type],
    prototypeId: s.id,
    description: `A fictional ${s.type.toLowerCase()} ${s.level.toLowerCase()} profile used to demonstrate how families can understand costs, programmes and missing facts before contacting a school.`,
    campuses: [
      {
        key: 'main',
        name: `${s.name} main campus`,
        areaId: area,
        address: `${s.district}, ${s.area} (fictional address)`,
        contactReviewed: true,
        offerings: [
          {
            key: 'main',
            level: LEVEL[s.level],
            programme: s.programme,
            grade: s.grade,
            mode: MODE[s.mode],
            languages: LANGS[s.language] ?? ['en'],
            fees,
            entry: [
              {
                system: 'Rwanda national curriculum',
                appliesTo: s.grade,
                rule: 'Entry requirements have not been published for this fictional offering. Ask the school.',
                status: 'unknown',
              },
            ],
          },
        ],
      },
    ],
  };
}

// Deliberate edge cases. Each documents the rule it exercises.
const EDGE_CASES: InstitutionSpec[] = [
  {
    key: 'e-multi',
    slug: 'ishami-schools-demo',
    name: 'Ishami Schools (demo)',
    type: 'private',
    description:
      'Fictional multi-campus institution: fees differ by campus and offering and must never be combined.',
    campuses: [
      {
        key: 'kicukiro',
        name: 'Ishami Kicukiro campus',
        areaId: 'kigali/kicukiro',
        address: 'Kicukiro, Kigali (fictional address)',
        contactReviewed: true,
        offerings: [
          {
            key: 'secondary-day',
            level: 'secondary',
            programme: 'Mathematics, physics and computer science',
            grade: 'S4–S6',
            mode: 'day',
            languages: ['en'],
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 190000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'required',
                category: 'required_charges',
                label: 'Other required charges',
                compulsory: true,
                amount: 40000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'transport',
                category: 'transport',
                label: 'School bus (optional)',
                compulsory: false,
                amount: 60000,
                recurrence: 'per_term',
                status: 'supported',
              },
            ],
            entry: [
              {
                system: 'Rwanda national curriculum',
                appliesTo: 'S4 entry',
                rule: 'Published minimum: pass in the O-level national examination with mathematics. This is not an admission probability.',
                status: 'supported',
              },
            ],
            support: [
              {
                topic: 'learning_support',
                detail: 'A fictional learning-support coordinator is described; ask how support is arranged.',
                status: 'supported',
              },
            ],
          },
          {
            key: 'primary-day',
            level: 'primary',
            programme: 'Primary learning',
            grade: 'P1–P6',
            mode: 'day',
            languages: ['en', 'rw'],
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 95000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'required',
                category: 'required_charges',
                label: 'Other required charges',
                compulsory: true,
                amount: 20000,
                recurrence: 'per_term',
                status: 'supported',
              },
            ],
          },
        ],
      },
      {
        key: 'musanze',
        name: 'Ishami Musanze campus',
        areaId: 'northern/musanze',
        address: 'Musanze (fictional address)',
        contactReviewed: true,
        offerings: [
          {
            key: 'secondary-boarding',
            level: 'secondary',
            programme: 'Mathematics, physics and computer science',
            grade: 'S4–S6',
            mode: 'boarding',
            languages: ['en'],
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 230000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'boarding',
                category: 'boarding',
                label: 'Boarding and meals',
                compulsory: true,
                amount: 150000,
                recurrence: 'per_term',
                status: 'supported',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'e-above-boundary',
    slug: 'urumuri-secondary-demo',
    name: 'Urumuri Secondary (demo)',
    type: 'private',
    description:
      'Fictional record whose compulsory total is 255,000 RWF per term: just above a 250,000 budget.',
    campuses: [simpleCampus('kigali/gasabo', 'secondary', 'day', 205000, 50000)],
  },
  {
    key: 'e-stale',
    slug: 'agaciro-secondary-demo',
    name: 'Agaciro Secondary (demo)',
    type: 'private',
    description:
      'Fictional record whose only fee evidence expired: the fees are stale and need confirmation.',
    campuses: [
      {
        ...simpleCampus('kigali/kicukiro', 'secondary', 'day', 120000, 30000),
        offerings: [
          {
            ...simpleOffering('secondary', 'day', 120000, 30000, 'per_term', 'stale'),
            period: STALE_PERIOD,
          },
        ],
      },
    ],
  },
  {
    key: 'e-disputed',
    slug: 'ineza-academy-demo',
    name: 'Ineza Academy (demo)',
    type: 'private',
    description: 'Fictional record with a disputed compulsory charge reported through a correction.',
    campuses: [
      {
        ...simpleCampus('kigali/nyarugenge', 'secondary', 'day', 110000, 30000),
        offerings: [
          {
            ...simpleOffering('secondary', 'day', 110000, 30000),
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 110000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'required',
                category: 'required_charges',
                label: 'Other required charges',
                compulsory: true,
                amount: 30000,
                recurrence: 'per_term',
                status: 'disputed',
                note: 'A correction report says this amount is out of date. Under review.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'e-once',
    slug: 'impano-secondary-demo',
    name: 'Impano Secondary (demo)',
    type: 'government_aided',
    description:
      'Fictional record with a compulsory one-off registration fee that cannot be added to a per-term total.',
    campuses: [
      {
        ...simpleCampus('kigali/gasabo', 'secondary', 'day', 90000, 20000),
        offerings: [
          {
            ...simpleOffering('secondary', 'day', 90000, 20000),
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 90000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'required',
                category: 'required_charges',
                label: 'Other required charges',
                compulsory: true,
                amount: 20000,
                recurrence: 'per_term',
                status: 'supported',
              },
              {
                key: 'registration',
                category: 'registration',
                label: 'Registration (first year only)',
                compulsory: true,
                amount: 15000,
                recurrence: 'once',
                status: 'supported',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'e-zero',
    slug: 'ubuntu-public-secondary-demo',
    name: 'Ubuntu Public Secondary (demo)',
    type: 'public',
    description:
      'Fictional public school whose tuition is an evidenced zero. Zero is a fact, not a missing value.',
    campuses: [
      {
        ...simpleCampus('kigali/kicukiro', 'secondary', 'day', 0, 40000),
        offerings: [
          {
            ...simpleOffering('secondary', 'day', 0, 40000),
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 0,
                recurrence: 'per_term',
                status: 'supported',
                note: 'Fictional fee-free tuition.',
              },
              {
                key: 'required',
                category: 'required_charges',
                label: 'Other required charges',
                compulsory: true,
                amount: 40000,
                recurrence: 'per_term',
                status: 'supported',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'e-no-location',
    slug: 'inganzo-secondary-demo',
    name: 'Inganzo Secondary (demo)',
    type: 'private',
    description: 'Fictional record with no confirmed campus location: it cannot be confirmed for any area.',
    campuses: [{ ...simpleCampus(null, 'secondary', 'day', 100000, 30000) }],
  },
  {
    key: 'e-schedule-unknown',
    slug: 'ikirezi-secondary-demo',
    name: 'Ikirezi Secondary (demo)',
    type: 'private',
    description:
      'Fictional record whose listed fees are known, but the school has not confirmed the list is complete.',
    campuses: [
      {
        ...simpleCampus('kigali/gasabo', 'secondary', 'day', 120000, 20000),
        offerings: [{ ...simpleOffering('secondary', 'day', 120000, 20000), feeScheduleStatus: 'unknown' }],
      },
    ],
  },
  {
    key: 'e-mixed-mode',
    slug: 'umurage-secondary-demo',
    name: 'Umurage Secondary (demo)',
    type: 'government_aided',
    description: 'Fictional school that offers both day and boarding places for the same programme.',
    campuses: [{ ...simpleCampus('kigali/nyarugenge', 'secondary', 'day_and_boarding', 140000, 45000) }],
  },
  {
    key: 'e-usd',
    slug: 'horizon-international-demo',
    name: 'Horizon International (demo)',
    type: 'international',
    description:
      'Fictional school priced in US dollars. Scour does not convert currencies without an approved rule.',
    campuses: [
      {
        ...simpleCampus('kigali/kicukiro', 'secondary', 'day', 0, 0),
        offerings: [
          {
            ...simpleOffering('secondary', 'day', 0, 0),
            languages: ['en', 'fr'],
            fees: [
              {
                key: 'tuition',
                category: 'tuition',
                label: 'Tuition',
                compulsory: true,
                amount: 180000,
                currency: 'USD',
                recurrence: 'per_term',
                status: 'supported',
                note: 'USD 1,800.00 per term (fictional).',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'e-withdrawn',
    slug: 'withdrawn-school-demo',
    name: 'Withdrawn School (demo)',
    type: 'private',
    status: 'withdrawn',
    description: 'Fictional withdrawn record. It must never appear in public results.',
    campuses: [simpleCampus('kigali/gasabo', 'secondary', 'day', 50000, 10000)],
  },
  {
    key: 'e-unreviewed-contact',
    slug: 'isano-primary-demo',
    name: 'Isano Primary (demo)',
    type: 'private',
    description: 'Fictional record whose contact route is not yet reviewed, so no contact action is shown.',
    campuses: [{ ...simpleCampus('southern/huye', 'primary', 'day', 60000, 15000), contactReviewed: false }],
  },
];

function simpleOffering(
  level: string,
  mode: string,
  tuition: number,
  required: number,
  recurrence: 'per_term' | 'per_year' = 'per_term',
  evidenceKey?: string,
): OfferingSpec {
  return {
    key: 'main',
    level,
    programme: level === 'primary' ? 'Primary learning' : 'General secondary',
    grade: level === 'primary' ? 'P1–P6' : 'S1–S6',
    mode,
    languages: ['en', 'rw'],
    periodEvidenceKey: evidenceKey,
    fees: [
      {
        key: 'tuition',
        category: 'tuition',
        label: 'Tuition',
        compulsory: true,
        amount: tuition,
        recurrence,
        status: 'supported',
        evidenceKey,
      },
      {
        key: 'required',
        category: 'required_charges',
        label: 'Other required charges',
        compulsory: true,
        amount: required,
        recurrence,
        status: 'supported',
        evidenceKey,
      },
    ],
  };
}

function simpleCampus(
  areaId: string | null,
  level: string,
  mode: string,
  tuition: number,
  required: number,
): CampusSpec {
  return {
    key: 'main',
    name: 'Main campus',
    areaId,
    address: areaId ? 'Fictional address' : null,
    contactReviewed: true,
    offerings: [simpleOffering(level, mode, tuition, required)],
  };
}

function build(): string {
  const raw = readFileSync(prototypeData, 'utf8');
  const json = raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1);
  const prototype = JSON.parse(json) as PrototypeSchool[];
  if (prototype.length !== 50) throw new Error(`Expected 50 prototype schools, found ${prototype.length}`);
  const institutions = [...prototype.map(fromPrototype), ...EDGE_CASES];

  const out: string[] = [];
  out.push(`-- GENERATED by scripts/generate-synthetic-fixtures.ts — do not edit by hand.`);
  out.push(`-- Fixture version ${FIXTURE_VERSION}. All records are fictional and environment = 'synthetic'.`);
  out.push(`-- Loaded only by local \`supabase db reset\`; a production database rejects these rows (N08).`);
  out.push('begin;');
  out.push(
    `insert into public.sources (id, environment, kind, title, publisher, rights_status, rights_note, obtained_on) values (${q(SOURCE_ID)}, 'synthetic', 'synthetic_fixture', 'Scour synthetic fixture set ${FIXTURE_VERSION}', 'Scour (fictional demonstration data)', 'synthetic', 'Fictional data created for development and demonstration. Not a description of any real school.', '2026-10-05');`,
  );
  const ev = (key: string, from: string, to: string, due: string) =>
    `insert into public.evidence (id, source_id, public_summary, observed_on, reviewed_on, effective_from, effective_to, review_due_on) values (${q(uuid(`evidence:${key}`))}, ${q(SOURCE_ID)}, ${q(`Fictional fixture fact (${key}).`)}, '2026-10-05', '2026-10-05', '${from}', '${to}', '${due}');`;
  out.push(ev('current', PERIOD.startsOn, PERIOD.endsOn, '2027-01-31'));
  out.push(ev('identity', '2026-01-01', '2027-12-31', '2027-06-30'));
  out.push(
    `insert into public.evidence (id, source_id, public_summary, observed_on, reviewed_on, effective_from, effective_to, review_due_on) values (${q(uuid('evidence:stale'))}, ${q(SOURCE_ID)}, 'Fictional fee list for the previous academic year. Expired.', '2025-08-15', '2025-08-20', '${STALE_PERIOD.startsOn}', '2026-07-31', '2026-07-31');`,
  );
  const evid = (key?: string) => uuid(`evidence:${key ?? 'current'}`);

  for (const inst of institutions) {
    const instId = uuid(`institution:${inst.key}`);
    out.push(
      `insert into public.institutions (id, environment, slug, name, institution_type, description, status, identity_evidence_id) values (${q(instId)}, 'synthetic', ${q(inst.slug)}, ${q(inst.name)}, '${inst.type}', ${q(inst.description)}, '${inst.status ?? 'published'}', ${q(evid('identity'))});`,
    );
    for (const campus of inst.campuses) {
      const campusId = uuid(`campus:${inst.key}:${campus.key}`);
      const located = campus.areaId != null;
      out.push(
        `insert into public.campuses (id, institution_id, environment, name, area_id, address_text, location_status, location_evidence_id) values (${q(campusId)}, ${q(instId)}, 'synthetic', ${q(campus.name)}, ${q(campus.areaId)}, ${q(campus.address)}, '${located ? 'supported' : 'unknown'}', ${located ? q(evid('identity')) : 'null'});`,
      );
      out.push(
        `insert into public.contact_routes (id, campus_id, kind, label, value, reviewed_on) values (${q(uuid(`contact:${inst.key}:${campus.key}`))}, ${q(campusId)}, 'email', 'Admissions office (demo)', ${q(`admissions@${inst.slug}.example.invalid`)}, ${campus.contactReviewed ? "'2026-10-05'" : 'null'});`,
      );
      for (const off of campus.offerings) {
        const offId = uuid(`offering:${inst.key}:${campus.key}:${off.key}`);
        out.push(
          `insert into public.offerings (id, institution_id, campus_id, level, programme_name, grade_range, curriculum, mode, teaching_languages) values (${q(offId)}, ${q(instId)}, ${q(campusId)}, '${off.level}', ${q(off.programme)}, ${q(off.grade)}, 'Fictional curriculum description', '${off.mode}', array[${off.languages.map(q).join(', ')}]::text[]);`,
        );
        const period = off.period ?? PERIOD;
        const periodId = uuid(`period:${inst.key}:${campus.key}:${off.key}`);
        const scheduleStatus = off.feeScheduleStatus ?? 'supported';
        out.push(
          `insert into public.offering_periods (id, offering_id, label, starts_on, ends_on, fee_schedule_status, fee_schedule_evidence_id) values (${q(periodId)}, ${q(offId)}, ${q(period.label)}, '${period.startsOn}', '${period.endsOn}', '${scheduleStatus}', ${scheduleStatus === 'supported' ? q(evid(off.periodEvidenceKey)) : 'null'});`,
        );
        for (const fee of off.fees) {
          const hasAmount = fee.status === 'supported' || fee.status === 'disputed';
          out.push(
            `insert into public.fee_items (id, offering_period_id, category, label, compulsory, amount_minor, currency, recurrence, fact_status, evidence_id, note) values (${q(uuid(`fee:${inst.key}:${campus.key}:${off.key}:${fee.key}`))}, ${q(periodId)}, '${fee.category}', ${q(fee.label)}, ${fee.compulsory}, ${hasAmount ? n(fee.amount) : 'null'}, '${fee.currency ?? 'RWF'}', '${fee.recurrence}', '${fee.status}', ${fee.status === 'unknown' ? 'null' : q(evid(fee.evidenceKey))}, ${q(fee.note)});`,
          );
        }
        for (const [i, e] of (off.entry ?? []).entries()) {
          out.push(
            `insert into public.entry_requirements (id, offering_id, qualification_system, applies_to, rule_text, fact_status, evidence_id) values (${q(uuid(`entry:${inst.key}:${campus.key}:${off.key}:${i}`))}, ${q(offId)}, ${q(e.system)}, ${q(e.appliesTo)}, ${q(e.rule)}, '${e.status}', ${e.status === 'supported' ? q(evid()) : 'null'});`,
          );
        }
        for (const [i, s] of (off.support ?? []).entries()) {
          out.push(
            `insert into public.support_facts (id, offering_id, topic, detail, fact_status, evidence_id) values (${q(uuid(`support:${inst.key}:${campus.key}:${off.key}:${i}`))}, ${q(offId)}, '${s.topic}', ${q(s.detail)}, '${s.status}', ${s.status === 'supported' ? q(evid()) : 'null'});`,
          );
        }
      }
    }
    out.push(
      `insert into public.publications (institution_id, institution_version, snapshot, reason) select ${q(instId)}, 1, coalesce(jsonb_agg(doc), '[]'::jsonb), 'Initial synthetic fixture load ${FIXTURE_VERSION}' from public.catalogue_offerings(p_institution_slug => ${q(inst.slug)}, p_on => '2026-10-07') as doc;`,
    );
  }
  out.push('commit;');
  return out.join('\n') + '\n';
}

writeFileSync(outFile, build(), 'utf8');
console.log(`Wrote ${outFile} (${FIXTURE_VERSION})`);
