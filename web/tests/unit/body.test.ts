import { expect, it } from 'vitest';
import { boundedBody } from '@/server/api/body';
it('rejects oversized unknown-length streams while bounded', async () => {
  let cancelled = false;
  const body = new ReadableStream({
    pull(c) {
      c.enqueue(new Uint8Array(1024));
    },
    cancel() {
      cancelled = true;
    },
  });
  const request = new Request('http://localhost/', { method: 'POST', body, duplex: 'half' } as RequestInit);
  await expect(boundedBody(request, 2048)).rejects.toMatchObject({ kind: 'size' });
  expect(cancelled).toBe(true);
});
it('stalled bodies time out and cancel their reader', async () => {
  let cancelled = false;
  const body = new ReadableStream({
    cancel() {
      cancelled = true;
    },
  });
  await expect(
    boundedBody(
      new Request('http://localhost/', { method: 'POST', body, duplex: 'half' } as RequestInit),
      2048,
      20,
    ),
  ).rejects.toMatchObject({ kind: 'timeout' });
  expect(cancelled).toBe(true);
});
it('accepts valid multibyte UTF-8 split across chunks', async () => {
  const bytes = new TextEncoder().encode('Scour · Kigali');
  const body = new ReadableStream({
    start(c) {
      c.enqueue(bytes.slice(0, 7));
      c.enqueue(bytes.slice(7));
      c.close();
    },
  });
  expect(
    await boundedBody(
      new Request('http://localhost/', { method: 'POST', body, duplex: 'half' } as RequestInit),
      100,
    ),
  ).toBe('Scour · Kigali');
});
