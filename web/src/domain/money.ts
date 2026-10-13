// Exact money in integer minor units. Never use floating point for amounts or budget comparisons.

export interface Money {
  readonly amountMinor: bigint;
  readonly currency: string;
  readonly exponent: number;
}

const DECIMAL = /^\d{1,15}(\.\d{1,3})?$/;

/** Parses a user-entered major-unit amount ("250000", "1800.50") exactly. Rejects more decimals than the currency allows. */
export function parseMajorAmount(input: string, currency: string, exponent: number): Money | null {
  const value = input.trim().replace(/[,\s_]/g, '');
  if (!DECIMAL.test(value)) return null;
  const [whole = '0', fraction = ''] = value.split('.');
  if (fraction.length > exponent) return null;
  const minor = BigInt(whole) * 10n ** BigInt(exponent) + BigInt(fraction.padEnd(exponent, '0') || '0');
  return { amountMinor: minor, currency, exponent };
}

export function moneyFromMinorString(amountMinor: string, currency: string, exponent: number): Money {
  if (!/^\d{1,18}$/.test(amountMinor)) throw new Error(`Invalid minor-unit amount: ${amountMinor}`);
  return { amountMinor: BigInt(amountMinor), currency, exponent };
}

export function sameCurrency(a: Money, b: Money): boolean {
  return a.currency === b.currency && a.exponent === b.exponent;
}

export function addMoney(a: Money, b: Money): Money {
  if (!sameCurrency(a, b)) throw new Error(`Cannot add ${a.currency} and ${b.currency}`);
  return { ...a, amountMinor: a.amountMinor + b.amountMinor };
}

export function compareMoney(a: Money, b: Money): -1 | 0 | 1 {
  if (!sameCurrency(a, b)) throw new Error(`Cannot compare ${a.currency} and ${b.currency}`);
  return a.amountMinor < b.amountMinor ? -1 : a.amountMinor > b.amountMinor ? 1 : 0;
}

export function zero(currency: string, exponent: number): Money {
  return { amountMinor: 0n, currency, exponent };
}

/** Decimal string in major units with exactly `exponent` decimals, e.g. "1800.00". */
export function toMajorString(m: Money): string {
  const digits = m.amountMinor.toString().padStart(m.exponent + 1, '0');
  if (m.exponent === 0) return digits;
  return `${digits.slice(0, -m.exponent)}.${digits.slice(-m.exponent)}`;
}

/** Human display, e.g. "250,000 RWF" or "1,800.00 USD". */
export function formatMoney(m: Money): string {
  const [whole = '0', fraction] = toMajorString(m).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${fraction ? `${grouped}.${fraction}` : grouped} ${m.currency}`;
}

export interface MoneyJson {
  amountMinor: string;
  currency: string;
  exponent: number;
  display: string;
}

export function moneyToJson(m: Money): MoneyJson {
  return {
    amountMinor: m.amountMinor.toString(),
    currency: m.currency,
    exponent: m.exponent,
    display: formatMoney(m),
  };
}
