'use client';
import { useCallback, useState } from 'react';

export interface ActionFailure {
  message: string;
  code: string;
  fieldErrors: { field: string; message: string }[];
  retryable: boolean;
}

export class ActionError extends Error {
  constructor(readonly failure: ActionFailure) {
    super(failure.message);
  }
}

/** Calls a Scour API route. Success means the server committed the change and replied with its result. */
export async function callApi<T = unknown>(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; form?: FormData } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/v1/' + path.replace(/^\//, ''), {
      method: init.method ?? (init.body !== undefined || init.form ? 'POST' : 'GET'),
      headers: init.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
      signal: AbortSignal.timeout(20000),
      cache: 'no-store',
    });
  } catch {
    throw new ActionError({
      code: 'network',
      message: 'Scour could not be reached. Check your connection; your input is kept.',
      fieldErrors: [],
      retryable: true,
    });
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const e = data?.error;
    throw new ActionError({
      code: e?.code ?? 'unknown',
      message:
        e?.code === 'sign_in_required'
          ? 'Your session has ended. Sign in again to continue; your input on this page is kept.'
          : (e?.message ?? 'Something went wrong. Please try again.'),
      fieldErrors: Array.isArray(e?.fieldErrors) ? e.fieldErrors : [],
      retryable: Boolean(e?.retryable),
    });
  }
  return (data && typeof data === 'object' && 'result' in data ? data.result : data) as T;
}

/** Tracks one mutation: busy state prevents double submission; failures keep their details for display. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [success, setSuccess] = useState('');
  const run = useCallback(async <T>(fn: () => Promise<T>, successMessage = ''): Promise<T | undefined> => {
    setBusy(true);
    setFailure(null);
    setSuccess('');
    try {
      const result = await fn();
      setSuccess(successMessage);
      return result;
    } catch (e) {
      setFailure(
        e instanceof ActionError
          ? e.failure
          : {
              code: 'unknown',
              message: 'Something went wrong. Please try again.',
              fieldErrors: [],
              retryable: true,
            },
      );
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { run, busy, failure, success, setFailure, setSuccess };
}

export function newKey(): string {
  return crypto.randomUUID();
}

/**
 * The record version to send with the next change. A successful action returns the new version, which is
 * used immediately so a quick second action is not refused while the page refresh is still arriving.
 */
export function useLatestVersion(serverVersion: number) {
  const [local, setLocal] = useState(serverVersion);
  const version = Math.max(serverVersion, local);
  const record = useCallback((result: unknown) => {
    const v = (result as { version?: unknown } | null | undefined)?.version;
    if (typeof v === 'number') setLocal((cur) => Math.max(cur, v));
  }, []);
  return [version, record] as const;
}
