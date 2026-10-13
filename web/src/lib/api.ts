'use client';
// Typed browser client for /api/v1. Every call is abortable and bounded by a timeout.
import type { Comparison } from '@/domain/matching/compare';
import type { CanonicalNeeds } from '@/domain/needs';
import type { SearchOutcome } from '@/domain/matching/search';

export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors: { field: string; message: string }[];
  retryable: boolean;
  requestId: string;
}

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody | null,
  ) {
    super(body?.message ?? `Request failed (${status})`);
  }
}

const TIMEOUT_MS = 15_000;

async function postJson<T>(path: string, body: unknown, signal: AbortSignal): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  const json = (await res.json().catch(() => null)) as unknown;
  if (!res.ok)
    throw new ApiRequestError(res.status, (json as { error?: ApiErrorBody } | null)?.error ?? null);
  return json as T;
}

export type SearchResponse = SearchOutcome & {
  searchId: string;
  requestId: string;
  environment: 'synthetic' | 'production';
};

export interface InterpretResponse {
  requestId: string;
  needs: CanonicalNeeds;
  budgetHint: { amount: string; currency: 'RWF' | 'USD' } | null;
  extractor: { id: string; kind: 'basic_reader' | 'ai_provider'; live: boolean; label: string };
}

export type CompareResponse = Comparison & { requestId: string; evaluatedOn: string };

export const api = {
  search: (needs: CanonicalNeeds, signal: AbortSignal) =>
    postJson<SearchResponse>('/api/v1/search', { requestId: crypto.randomUUID(), needs }, signal),
  interpret: (text: string, needsVersion: number, signal: AbortSignal) =>
    postJson<InterpretResponse>(
      '/api/v1/interpret',
      { requestId: crypto.randomUUID(), text, needsVersion },
      signal,
    ),
  compare: (offeringIds: string[], signal: AbortSignal) =>
    postJson<CompareResponse>('/api/v1/compare', { requestId: crypto.randomUUID(), offeringIds }, signal),
};

/** Distinguishes a user/edit-triggered abort (ignore) from a timeout or network failure (show). */
export function describeFailure(err: unknown): { aborted: boolean; message: string; retryable: boolean } {
  if (err instanceof DOMException && err.name === 'AbortError')
    return { aborted: true, message: '', retryable: false };
  if (err instanceof DOMException && err.name === 'TimeoutError') {
    return {
      aborted: false,
      message: 'This is taking too long. Your request is kept; please try again.',
      retryable: true,
    };
  }
  if (err instanceof ApiRequestError) {
    return {
      aborted: false,
      message: err.body?.message ?? 'Something went wrong. Please try again.',
      retryable: err.body?.retryable ?? true,
    };
  }
  return {
    aborted: false,
    message: 'We couldn’t reach Scour. Check your connection; your request is kept.',
    retryable: true,
  };
}
