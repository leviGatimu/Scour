'use client';
export async function operatorRequest<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch('/api/v1/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  });
  const data = await r.json();
  if (!r.ok)
    throw new Error(
      [
        data.error?.message ?? 'Action failed. Please try again.',
        ...(data.error?.fieldErrors ?? [])
          .slice(0, 3)
          .map((f: { field: string; message: string }) => f.field + ': ' + f.message),
      ].join(' '),
    );
  return data as T;
}
