// Provider-independent assistant boundary. There is no live provider configured.
import { z } from 'zod';
import { canonicalNeedsSchema, type CanonicalNeeds } from './needs';
import { isEvidenceCurrent, type OfferingRecord } from './catalogue';
export const MAX_ASSISTANT_TEXT = 1200;
export const MAX_ASSISTANT_TURNS = 8;
export const MAX_TOOL_CALLS = 3;
export const toolSchema = z.discriminatedUnion('tool', [
  z.object({ tool: z.literal('search'), needs: canonicalNeedsSchema }).strict(),
  z.object({ tool: z.literal('coverage') }).strict(),
  z.object({ tool: z.literal('offering'), offeringId: z.uuid() }).strict(),
  z
    .object({
      tool: z.literal('compare'),
      offeringIds: z
        .array(z.uuid())
        .min(1)
        .max(3)
        .refine((ids) => new Set(ids).size === ids.length),
    })
    .strict(),
]);
export interface ExtractionProvider {
  readonly id: string;
  extract(input: { text: string; needsVersion: number; signal: AbortSignal }): Promise<unknown>;
}
export async function validatedExtraction(
  provider: ExtractionProvider,
  text: string,
  needsVersion: number,
  signal: AbortSignal,
  timeoutMs = 8000,
): Promise<CanonicalNeeds> {
  if (text.trim().length < 3 || text.length > MAX_ASSISTANT_TEXT)
    throw new Error('Describe needs in 3–1200 characters.');
  if (signal.aborted) throw signal.reason;
  const deadline = AbortSignal.timeout(timeoutMs);
  const bounded = AbortSignal.any([signal, deadline]);
  let cancel: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    cancel = () => reject(bounded.reason);
    bounded.addEventListener('abort', cancel, { once: true });
  });
  try {
    const output = await Promise.race([provider.extract({ text, needsVersion, signal: bounded }), aborted]);
    const needs = canonicalNeedsSchema.parse(output);
    if (needs.needsVersion !== needsVersion || needs.partialAcknowledgedForVersion !== null)
      throw new Error('Provider cannot change request identity or grant partial acknowledgement.');
    return needs;
  } finally {
    bounded.removeEventListener('abort', cancel);
  }
}
const claimSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('programme'),
      offeringId: z.uuid(),
      offeringVersion: z.number().int().positive(),
      evidenceId: z.uuid(),
      value: z.string().max(200),
    })
    .strict(),
  z
    .object({
      kind: z.literal('fee'),
      offeringId: z.uuid(),
      offeringVersion: z.number().int().positive(),
      feeItemId: z.uuid(),
      evidenceId: z.uuid(),
      amountMinor: z.string().regex(/^\d{1,18}$/),
      currency: z.string().regex(/^[A-Z]{3}$/),
      recurrence: z.enum(['per_term', 'per_year', 'once']),
    })
    .strict(),
  z
    .object({
      kind: z.literal('entry_rule'),
      offeringId: z.uuid(),
      offeringVersion: z.number().int().positive(),
      entryId: z.uuid(),
      evidenceId: z.uuid(),
      value: z.string().max(2000),
    })
    .strict(),
]);
export type GroundedClaim = z.infer<typeof claimSchema>;
/** Only structured facts that exactly match returned current records can become critical claims. */
export function validateClaims(output: unknown, records: OfferingRecord[], on: string): GroundedClaim[] {
  const claims = z.array(claimSchema).max(30).parse(output);
  for (const c of claims) {
    const r = records.find((r) => r.offeringId === c.offeringId && r.offeringVersion === c.offeringVersion);
    if (!r) throw Error('Unknown offering/version citation.');
    if (c.kind === 'programme') {
      const f = r.essentialFacts.find((f) => f.criterion === 'programme');
      if (
        c.value !== r.programmeName ||
        f?.status !== 'supported' ||
        f.evidence?.id !== c.evidenceId ||
        !isEvidenceCurrent(f.evidence, on)
      )
        throw Error('Unsupported programme claim.');
    }
    if (c.kind === 'fee') {
      const f = r.period?.feeItems.find((f) => f.id === c.feeItemId);
      if (
        !r.period?.isCurrent ||
        r.period.startsOn > on ||
        r.period.endsOn < on ||
        !f ||
        f.status !== 'supported' ||
        f.evidence?.id !== c.evidenceId ||
        !isEvidenceCurrent(f.evidence, on) ||
        f.amountMinor !== c.amountMinor ||
        f.currency !== c.currency ||
        f.recurrence !== c.recurrence
      )
        throw Error('Unsupported fee claim.');
    }
    if (c.kind === 'entry_rule') {
      const f = r.entryRequirements.find((f) => f.id === c.entryId);
      if (
        !f ||
        f.status !== 'supported' ||
        f.evidence?.id !== c.evidenceId ||
        !isEvidenceCurrent(f.evidence, on) ||
        f.ruleText !== c.value
      )
        throw Error('Unsupported entry-rule claim.');
    }
  }
  return claims;
}
