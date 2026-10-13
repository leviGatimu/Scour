// Basic request reader: a deterministic English keyword reader. It is NOT artificial intelligence and must be
// labelled as such wherever its output is shown. It proposes canonical needs; the visitor always reviews them.
// Anything it cannot map to a supported need is kept as an unsupported need, never dropped.
import type { EducationLevel, InstitutionType } from './catalogue';
import { MAX_UNSUPPORTED_NEEDS, MAX_UNSUPPORTED_NEED_LENGTH, emptyNeeds, type CanonicalNeeds } from './needs';

export const BASIC_READER_ID = 'basic-reader-2026-10-07.1';
export const MAX_REQUEST_TEXT = 1200;

export interface AreaRef {
  id: string;
  name: string;
  kind: 'province' | 'district';
}

const LEVEL_WORDS: [RegExp, EducationLevel][] = [
  [/\b(nursery|pre-?school|kindergarten|early years|ecd)\b/i, 'nursery'],
  [/\b(primary|p[1-6])\b/i, 'primary'],
  [/\b(secondary|high school|o-?level|a-?level|s[1-6])\b/i, 'secondary'],
  [/\b(tvet|technical|vocational|polytechnic)\b/i, 'tvet'],
  [/\b(university|college degree|bachelor'?s?|undergraduate)\b/i, 'university'],
];

const TYPE_WORDS: [RegExp, InstitutionType][] = [
  [/\bgovernment[- ]aided\b/i, 'government_aided'],
  [/\b(public|government)\b(?![- ]aided)/i, 'public'],
  [/\bprivate\b/i, 'private'],
  [/\binternational\b/i, 'international'],
];

/** Clause topics Scour cannot check yet. A clause matching one becomes an unsupported need. */
const UNSUPPORTED_TOPICS =
  /\b(support|special needs|dyslexi\w*|autis\w*|disabilit\w*|wheelchair|accessib\w*|sport\w*|music|art|club\w*|transport|bus|meals?|food|safe\w*|near|close to|walking|commute|minutes?|religio\w*|catholic|christian|muslim|adventist|uniform|quality|best|good results|exam results|pass rate|scholarship|bursar\w*|sponsor\w*|class size|small classes|teachers?|curriculum|cambridge|ib\b|french|kiswahili|swahili|science|stem|computer|ict)\b/i;

function findLevel(text: string): EducationLevel | null {
  for (const [re, level] of LEVEL_WORDS) if (re.test(text)) return level;
  return null;
}

function findArea(text: string, areas: readonly AreaRef[]): CanonicalNeeds['area'] {
  if (/\b(anywhere|any area|any location|all of rwanda|whole country)\b/i.test(text))
    return { kind: 'anywhere' };
  const lower = text.toLowerCase();
  // Prefer districts (more specific) over provinces; "Kigali" alone means Kigali City.
  const districts = areas.filter((a) => a.kind === 'district');
  for (const d of districts)
    if (new RegExp(`\\b${d.name.toLowerCase()}\\b`).test(lower)) return { kind: 'area', areaId: d.id };
  if (/\bkigali\b/.test(lower)) return { kind: 'area', areaId: 'kigali' };
  for (const p of areas.filter((a) => a.kind === 'province')) {
    const word = p.name.toLowerCase().replace(' province', '');
    if (new RegExp(`\\b${word}\\b(\\s+province)?`).test(lower)) return { kind: 'area', areaId: p.id };
  }
  return null;
}

type FoundBudget =
  { kind: 'any' } | { amount: string; currency: 'RWF' | 'USD'; period: 'per_term' | 'per_year' | null };

function findBudget(text: string): FoundBudget | null {
  if (/\b(any budget|no budget|cost doesn'?t matter|any price)\b/i.test(text)) return { kind: 'any' };
  const moneyContext =
    /(budget|under|below|within|up to|max(imum)?|less than|at most|afford|rwf|frw|usd|\$|francs?|dollars?)/i;
  if (!moneyContext.test(text)) return null;
  // Not preceded by a letter, so grade codes such as "S4" or "P6" are never read as money.
  const candidates = [
    ...text.matchAll(
      /(?<![A-Za-z\d])(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*(k|thousand|m|million)?\b\s*(rwf|frw|francs?|usd|dollars?)?/gi,
    ),
  ];
  const m = candidates.find((c) => c[3] || c[4] || c[1]!.replace(/,/g, '').length >= 4);
  if (!m) return null;
  const [, wholePart, fractionPart, scaleWord = '', currencyWord = ''] = m;
  const decimals = /^(k|thousand)$/i.test(scaleWord) ? 3 : /^(m|million)$/i.test(scaleWord) ? 6 : 0;
  const amount = shiftDecimal(wholePart!.replace(/,/g, ''), fractionPart ?? '', decimals);
  if (!amount || /^0+(\.0+)?$/.test(amount)) return null;
  const currency = /usd|dollar/i.test(currencyWord) || /\busd\b|\$/i.test(text) ? 'USD' : 'RWF';
  const period = /\b(per|a|each|every)\s+(year|annum)|\byearly\b|\bannual(ly)?\b/i.test(text)
    ? 'per_year'
    : /\b(per|a|each|every)\s+term\b|\btermly\b/i.test(text)
      ? 'per_term'
      : null;
  return { amount, currency, period };
}

/** Exact "1.5" × 10^6 → "1500000" by moving the decimal point; no floating point. */
function shiftDecimal(whole: string, fraction: string, places: number): string | null {
  const moved = fraction.padEnd(places, '0');
  const newWhole = (whole + moved.slice(0, places)).replace(/^0+(?=\d)/, '');
  const newFraction = moved.slice(places).replace(/0+$/, '');
  const result = newFraction ? `${newWhole}.${newFraction}` : newWhole;
  return /^\d{1,15}(\.\d{1,3})?$/.test(result) ? result : null;
}

function toBudgetNeed(found: ReturnType<typeof findBudget>): CanonicalNeeds['budget'] {
  if (!found) return null;
  if ('kind' in found) return found;
  // Period is essential and never guessed (BR01): without it the budget stays unstated and is asked for.
  if (!found.period) return null;
  return { kind: 'limit', amount: found.amount, currency: found.currency, period: found.period };
}

function findMode(text: string): CanonicalNeeds['mode'] {
  const day = /\bday(\s+school)?\b|\bday-?school\b/i.test(text);
  const boarding = /\bboarding\b/i.test(text);
  if (/\b(day or boarding|boarding or day|either day or boarding)\b/i.test(text)) return 'any';
  if (day && !boarding) return 'day';
  if (boarding && !day) return 'boarding';
  if (day && boarding) return 'any';
  return null;
}

function unsupportedClauses(text: string): string[] {
  const clauses = text
    .split(/[.;\n]|,|\bwith\b|\bthat has\b|\bwhich has\b|\band also\b|\balso\b/i)
    .map((c) => c.trim().replace(/\s+/g, ' '))
    .filter((c) => c.length >= 3);
  const out: string[] = [];
  for (const c of clauses) {
    const hit = c.match(UNSUPPORTED_TOPICS);
    if (!hit || hit.index === undefined) continue;
    // Keep a short window around the topic so the visitor sees what was not assessed, not the whole sentence.
    const words = c.split(' ');
    const at = c.slice(0, hit.index).split(' ').length - 1;
    const windowed = words.slice(Math.max(0, at - 2), at + 5).join(' ');
    const clean = windowed.replace(/^(and|or|but|a|an|the)\s+/i, '').slice(0, MAX_UNSUPPORTED_NEED_LENGTH);
    if (!out.some((x) => x.toLowerCase() === clean.toLowerCase())) out.push(clean);
    if (out.length >= MAX_UNSUPPORTED_NEEDS) break;
  }
  return out;
}

export interface ReaderResult {
  needs: CanonicalNeeds;
  readerId: string;
  /** An amount the reader saw without a period, offered to pre-fill the clarification form. */
  budgetHint: { amount: string; currency: 'RWF' | 'USD' } | null;
}

export function readRequest(text: string, areas: readonly AreaRef[], needsVersion: number): ReaderResult {
  const input = text.slice(0, MAX_REQUEST_TEXT);
  const budget = findBudget(input);
  const types = TYPE_WORDS.filter(([re]) => re.test(input)).map(([, t]) => t);
  const needs: CanonicalNeeds = {
    ...emptyNeeds(needsVersion),
    level: findLevel(input),
    area: findArea(input, areas),
    budget: toBudgetNeed(budget),
    mode: findMode(input),
    institutionTypes: types.length ? { values: [...new Set(types)], priority: 'essential' } : null,
    unsupportedNeeds: unsupportedClauses(input),
  };
  const budgetHint =
    budget && !('kind' in budget) && !budget.period
      ? { amount: budget.amount, currency: budget.currency }
      : null;
  return { needs, readerId: BASIC_READER_ID, budgetHint };
}
