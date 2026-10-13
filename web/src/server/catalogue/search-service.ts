import 'server-only';
import { z } from 'zod';
import { runSearch, validateNeeds, type SearchOutcome } from '@/domain/matching/search';
import { canonicalNeedsSchema, missingEssentials, type CanonicalNeeds } from '@/domain/needs';
import { HttpError } from '../api/http';
import { fetchAreas, fetchCandidates } from './repository';

export const searchRequestSchema = z
  .object({
    requestId: z.uuid(),
    needs: canonicalNeedsSchema,
  })
  .strict();

export type SearchResponse = SearchOutcome & {
  searchId: string;
  requestId: string;
  environment: 'synthetic' | 'production';
};

export async function knownAreaIds(): Promise<Set<string>> {
  return new Set((await fetchAreas()).map((a) => a.id));
}

export async function search(
  requestId: string,
  needs: CanonicalNeeds,
  on: string,
  environment: 'synthetic' | 'production',
): Promise<SearchResponse> {
  const fieldErrors = validateNeeds(needs, await knownAreaIds());
  if (fieldErrors.length > 0)
    throw new HttpError(422, 'validation_failed', 'Some needs need correcting.', fieldErrors);

  // Only fetch candidates when the request is complete; clarification never touches the catalogue.
  let candidates: Awaited<ReturnType<typeof fetchCandidates>> = { records: [], truncated: false };
  if (missingEssentials(needs).length === 0 && needs.level) {
    const areaId = needs.area?.kind === 'area' ? needs.area.areaId : null;
    candidates = await fetchCandidates(needs.level, areaId, on);
  }
  const outcome = runSearch(needs, candidates.records, on, candidates.truncated);
  return { ...outcome, searchId: crypto.randomUUID(), requestId, environment };
}
