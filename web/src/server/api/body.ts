export class BodyLimitError extends Error {
  constructor(readonly kind: 'size' | 'timeout') {
    super(kind === 'size' ? 'Request is too large.' : 'Request body timed out.');
  }
}
/** Reject oversized streaming bodies before accumulating them in memory, even without Content-Length. */
export async function boundedBody(request: Request, limit: number, timeoutMs = 5000): Promise<string> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new BodyLimitError('timeout')), timeoutMs);
  });
  try {
    while (true) {
      const next = await Promise.race([reader.read(), timeout]);
      if (next.done) break;
      size += next.value.byteLength;
      if (size > limit) throw new BodyLimitError('size');
      chunks.push(next.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } finally {
    clearTimeout(timer);
    void reader.cancel().catch(() => {});
  }
}
