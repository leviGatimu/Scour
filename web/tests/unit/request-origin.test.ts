import { describe, it, expect } from 'vitest';
import { isAllowedRequestOrigin } from '../../src/domain/request-origin';
describe('configured origin protection', () => {
  const expected = 'http://127.0.0.1:3102';
  it('accepts real browser origin when a proxy constructs a different internal URL', () =>
    expect(isAllowedRequestOrigin(expected, expected, 'same-origin')).toBe(true));
  it.each([
    null,
    'null',
    'https://evil.example',
    'http://127.0.0.1:3101',
    'http://127.0.0.1:3102@evil.example',
    'http://127.0.0.1:3102/path',
  ])('rejects absent or forged origin %s', (o) =>
    expect(isAllowedRequestOrigin(o, expected, null)).toBe(false),
  );
  it('rejects a cross-site fetch independently of the claimed origin', () =>
    expect(isAllowedRequestOrigin(expected, expected, 'cross-site')).toBe(false));
});
