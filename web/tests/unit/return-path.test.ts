import { describe, expect, it } from 'vitest';
import { safeReturnPath } from '@/domain/return-path';

describe('safeReturnPath (open-redirect protection)', () => {
  it.each([
    ['/jobs/0b7a0000-0000-4000-8000-000000000001/apply', '/jobs/0b7a0000-0000-4000-8000-000000000001/apply'],
    [
      '/schools/amahoro-learning-academy/introduce?offering=7da3dfe8-b5b1-5e31-aaf9-bea45e355e6a',
      '/schools/amahoro-learning-academy/introduce?offering=7da3dfe8-b5b1-5e31-aaf9-bea45e355e6a',
    ],
    ['/review', '/review'],
    ['/admin/commission', '/admin/commission'],
  ])('keeps the internal task %s', (raw, expected) => expect(safeReturnPath(raw)).toBe(expected));

  it.each([
    'https://evil.example/',
    '//evil.example/x',
    '/\\evil.example',
    '/api/v1/auth',
    '/jobs/../api/v1/auth',
    'javascript:alert(1)',
    '',
    null,
    '/unknown-page',
  ])('falls back for %s', (raw) => expect(safeReturnPath(raw)).toBe('/account'));

  it('drops query parameters that are not allowlisted', () => {
    expect(safeReturnPath('/jobs?next=https://evil.example&tab=open')).toBe('/jobs?tab=open');
  });
});
