// Display labels shared by server and client components. Pure functions only.
import type { CostSummaryJson } from '@/domain/matching/cost';
import { costGapMessage } from '@/domain/matching/evaluate';

export const LEVEL_LABEL: Record<string, string> = {
  nursery: 'Nursery',
  primary: 'Primary',
  secondary: 'Secondary',
  tvet: 'TVET',
  university: 'University',
};
export const TYPE_LABEL: Record<string, string> = {
  public: 'Public',
  government_aided: 'Government-aided',
  private: 'Private',
  international: 'International',
};
export const MODE_LABEL: Record<string, string> = {
  day: 'Day',
  boarding: 'Boarding',
  day_and_boarding: 'Day and boarding',
};
export const LANGUAGE_LABEL: Record<string, string> = {
  en: 'English',
  rw: 'Kinyarwanda',
  fr: 'French',
  sw: 'Kiswahili',
};
export const RECURRENCE_LABEL: Record<string, string> = {
  per_term: 'per term',
  per_year: 'per year',
  once: 'once',
};
export const PERIOD_WORD: Record<string, string> = { per_term: 'term', per_year: 'year' };
export const STATUS_LABEL: Record<string, string> = {
  supported: 'Supported by evidence',
  unknown: 'Unknown',
  disputed: 'Disputed',
  conflicting: 'Sources conflict',
  not_applicable: 'Not applicable',
};

export const LEVELS = ['nursery', 'primary', 'secondary', 'tvet', 'university'] as const;

/** One-line cost statement that never shows a missing fee as a number or as free. */
export function costHeadline(cost: CostSummaryJson): { label: string; value: string; note: string | null } {
  const label = `Compulsory total per ${PERIOD_WORD[cost.recurrence]}`;
  if (cost.complete && cost.total) return { label, value: cost.total.display, note: null };
  return { label, value: 'Not confirmed', note: costGapMessage(cost.gaps[0] ?? '') };
}

export function languagesLabel(codes: readonly string[]): string {
  return codes.length ? codes.map((c) => LANGUAGE_LABEL[c] ?? c).join(' / ') : 'Not published';
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
