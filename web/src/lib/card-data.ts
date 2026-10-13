import type { OfferingRecord } from '@/domain/catalogue';
import { costSummaryToJson, defaultCurrency, defaultRecurrence, summariseCost } from '@/domain/matching/cost';
import type { OfferingCardData } from '@/components/offering-card';

export function areaLabel(r: OfferingRecord): string {
  const a = r.campus.area;
  if (!a || r.campus.locationStatus !== 'supported') return 'Location not confirmed';
  return a.parent ? `${a.name}, ${a.parent.name}` : a.name;
}

/** Card data for browsing (no needs evaluated): cost uses the offering's own period and currency. */
export function cardFromRecord(r: OfferingRecord, on: string): OfferingCardData {
  const { currency, exponent } = defaultCurrency(r);
  return {
    offeringId: r.offeringId,
    slug: r.institution.slug,
    institutionName: r.institution.name,
    institutionType: r.institution.type,
    level: r.level,
    mode: r.mode,
    areaLabel: areaLabel(r),
    programmeName: r.programmeName,
    cost: costSummaryToJson(summariseCost(r, on, defaultRecurrence(r), currency, exponent)),
  };
}
