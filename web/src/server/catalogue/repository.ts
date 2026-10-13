import 'server-only';
import { z } from 'zod';
import { offeringRecordSchema, type EducationLevel, type OfferingRecord } from '@/domain/catalogue';
import type { Database } from '../db/database.types';
import { publicDb } from '../db/public-client';
import { serverEnv } from '../env';

/** The catalogue could not be read. Distinct from an empty successful result (FR15). */
export class CatalogueUnavailableError extends Error {
  constructor(cause: unknown) {
    super('The school catalogue is temporarily unavailable.', { cause });
    this.name = 'CatalogueUnavailableError';
  }
}

export const CANDIDATE_LIMIT = 400;

const recordsSchema = z.array(offeringRecordSchema);

/** Defence in depth: the database already filters by environment; never serve a record from another one. */
function guardEnvironment(records: OfferingRecord[]): OfferingRecord[] {
  const expected = serverEnv().SCOUR_ENVIRONMENT;
  const wrong = records.find((r) => r.environment !== expected);
  if (wrong)
    throw new CatalogueUnavailableError(
      new Error(`Record ${wrong.offeringId} is ${wrong.environment}, expected ${expected}`),
    );
  return records;
}

type CatalogueArgs = Database['public']['Functions']['catalogue_offerings']['Args'];

async function callCatalogue(args: CatalogueArgs): Promise<OfferingRecord[]> {
  const { data, error } = await publicDb().rpc('catalogue_offerings', args);
  if (error) throw new CatalogueUnavailableError(error);
  const parsed = recordsSchema.safeParse(data ?? []);
  if (!parsed.success) throw new CatalogueUnavailableError(parsed.error);
  return guardEnvironment(parsed.data);
}

export async function fetchCandidates(
  level: EducationLevel,
  areaId: string | null,
  on: string,
): Promise<{ records: OfferingRecord[]; truncated: boolean }> {
  const records = await callCatalogue({
    p_level: level,
    p_area_id: areaId ?? undefined,
    p_on: on,
    p_limit: CANDIDATE_LIMIT + 1,
  });
  return { records: records.slice(0, CANDIDATE_LIMIT), truncated: records.length > CANDIDATE_LIMIT };
}

export async function fetchOfferings(ids: readonly string[], on: string): Promise<OfferingRecord[]> {
  if (ids.length === 0) return [];
  return callCatalogue({ p_offering_ids: [...ids], p_on: on, p_limit: ids.length });
}

export async function fetchInstitutionOfferings(slug: string, on: string): Promise<OfferingRecord[]> {
  return callCatalogue({ p_institution_slug: slug, p_on: on, p_limit: 50 });
}

export interface BrowseFilters {
  level: EducationLevel | null;
  areaId: string | null;
}

export async function browseCatalogue(
  filters: BrowseFilters,
  on: string,
  limit = 120,
): Promise<OfferingRecord[]> {
  return callCatalogue({
    p_level: filters.level ?? undefined,
    p_area_id: filters.areaId ?? undefined,
    p_on: on,
    p_limit: limit,
  });
}

const areaRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['province', 'district']),
  parent_id: z.string().nullable(),
});
export type AreaRow = z.infer<typeof areaRowSchema>;

let areaCache: { at: number; rows: AreaRow[] } | null = null;
const AREA_TTL_MS = 10 * 60 * 1000;

/** Administrative reference data; small and slow-changing, so cached per server instance. */
export async function fetchAreas(): Promise<AreaRow[]> {
  if (areaCache && Date.now() - areaCache.at < AREA_TTL_MS) return areaCache.rows;
  const { data, error } = await publicDb().from('areas').select('id, name, kind, parent_id').order('id');
  if (error) throw new CatalogueUnavailableError(error);
  const rows = z.array(areaRowSchema).parse(data);
  areaCache = { at: Date.now(), rows };
  return rows;
}

const coverageRowSchema = z.object({
  level: z.string(),
  province_id: z.string().nullable(),
  province_name: z.string().nullable(),
  offering_count: z.number(),
  institution_count: z.number(),
  environment: z.enum(['synthetic', 'production']),
});
export type CoverageRow = z.infer<typeof coverageRowSchema>;

export async function fetchCoverage(): Promise<CoverageRow[]> {
  const { data, error } = await publicDb().rpc('catalogue_coverage');
  if (error) throw new CatalogueUnavailableError(error);
  return z.array(coverageRowSchema).parse(data ?? []);
}

/** Public seek cursor: bounded page requests can traverse more than the single-search candidate ceiling. */
export async function browsePage(
  filters: BrowseFilters,
  on: string,
  after: { name: string; id: string } | null,
  limit: number,
) {
  const { data, error } = await publicDb().rpc('catalogue_page', {
    p_level: filters.level ?? undefined,
    p_area_id: filters.areaId ?? undefined,
    p_on: on,
    p_after_name: after?.name,
    p_after_id: after?.id,
    p_limit: limit,
  });
  if (error) throw new CatalogueUnavailableError(error);
  return guardEnvironment(recordsSchema.parse(data ?? []));
}
