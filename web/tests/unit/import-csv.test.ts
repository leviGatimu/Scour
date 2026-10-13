import { describe, it, expect } from 'vitest';
import { parseImportCsv } from '../../src/domain/import-csv';
import { changesSchema } from '../../src/domain/operator';
const header = 'offeringId,baseVersion,programmeName,mode,feeItemId,amountMinor,feeStatus,evidenceId,reason';
describe('bounded import CSV', () => {
  it('preserves quoted commas and doubled quotes across CRLF lines', () => {
    const csv =
      header +
      '\r\n' +
      'offering,1,"Name, ""quoted""",day,fee,1200,supported,evidence,"A reviewed reason"\r\n';
    expect(parseImportCsv(csv)).toEqual([
      {
        offeringId: 'offering',
        baseVersion: '1',
        changes: {
          programmeName: 'Name, "quoted"',
          mode: 'day',
          fees: [{ feeItemId: 'fee', amountMinor: '1200', status: 'supported' }],
        },
        evidenceId: 'evidence',
        reason: 'A reviewed reason',
      },
    ]);
  });
  it('accepts BOM and quoted newlines without changing row count', () => {
    const csv = '\uFEFF' + header + '\n' + 'o,1,Programme,day,,,,e,"Reviewed\nsource note"';
    expect(parseImportCsv(csv)[0]?.reason).toBe('Reviewed\nsource note');
  });
  it('keeps unknown amounts null for database quarantine and never invents zero', () => {
    expect(
      (
        parseImportCsv(header + '\no,1,,,f,unknown,unknown,e,Review reason')[0]?.changes as {
          fees: { amountMinor: string | null }[];
        }
      ).fees[0]?.amountMinor,
    ).toBeNull();
  });
  it.each([header + '\no,1,"unfinished', header + '\no,1,"closed"x,,,,,e,reason', header + '\no,1,short'])(
    'rejects malformed CSV',
    (csv) => expect(() => parseImportCsv(csv)).toThrow(),
  );
  it('rejects missing headers, empty batches and over-size input', () => {
    for (const csv of ['', header, header + '\n' + 'x'.repeat(12001)])
      expect(() => parseImportCsv(csv)).toThrow();
  });
  it('rejects more than fifty rows', () =>
    expect(() =>
      parseImportCsv(header + '\n' + Array(51).fill('o,1,P,day,,,,e,reason').join('\n')),
    ).toThrow());
  it('rejects null and duplicate language changes', () => {
    expect(changesSchema.safeParse(null).success).toBe(false);
    expect(changesSchema.safeParse({ teachingLanguages: ['en', 'en'] }).success).toBe(false);
  });
});
