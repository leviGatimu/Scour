import 'server-only';
import { BASIC_READER_ID, MAX_REQUEST_TEXT, readRequest } from '@/domain/basic-reader';
import { canonicalNeedsSchema, type CanonicalNeeds } from '@/domain/needs';
import { serverEnv } from '../env';
import { fetchAreas } from '../catalogue/repository';

export interface ExtractorInfo {
  id: string;
  kind: 'basic_reader' | 'ai_provider';
  /** True only for a real, approved AI provider. The basic reader is never presented as AI. */
  live: boolean;
  label: string;
}

export interface Extraction {
  needs: CanonicalNeeds;
  budgetHint: { amount: string; currency: 'RWF' | 'USD' } | null;
  extractor: ExtractorInfo;
}

/** Replaceable boundary: any extractor must return canonical needs, which are re-validated here. */
export interface NeedsExtractor {
  info: ExtractorInfo;
  extract(text: string, needsVersion: number): Promise<Extraction>;
}

const basicReader: NeedsExtractor = {
  info: {
    id: BASIC_READER_ID,
    kind: 'basic_reader',
    live: false,
    label: 'Read by Scour’s basic request reader (keyword rules, not AI). Please check every need below.',
  },
  async extract(text, needsVersion) {
    const areas = await fetchAreas();
    const result = readRequest(text.slice(0, MAX_REQUEST_TEXT), areas, needsVersion);
    // Defence in depth: an extractor's output is untrusted until it passes the canonical schema.
    const needs = canonicalNeedsSchema.parse(result.needs);
    return { needs, budgetHint: result.budgetHint, extractor: this.info };
  },
};

export function activeExtractor(): NeedsExtractor {
  // No AI provider is approved yet (Docs/04-Development/Scour_Development_Plan.md, open decisions).
  switch (serverEnv().SCOUR_ASSISTANT_PROVIDER) {
    case 'none':
      return basicReader;
  }
}
