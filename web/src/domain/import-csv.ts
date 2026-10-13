const HEADERS = [
  'offeringId',
  'baseVersion',
  'programmeName',
  'mode',
  'feeItemId',
  'amountMinor',
  'feeStatus',
  'evidenceId',
  'reason',
];
/** Bounded RFC-style CSV reader: quotes, doubled quotes, CRLF and quoted newlines are explicit. */
export function parseImportCsv(text: string): Record<string, unknown>[] {
  if (text.length > 12000) throw Error('CSV must be at most 12,000 characters.');
  text = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [],
    field = '',
    quoted = false,
    closed = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else field += c;
      continue;
    }
    if (c === '"') {
      if (field || closed) throw Error('Quotes must start a field.');
      quoted = true;
      continue;
    }
    if (c === ',' || c === '\n' || c === '\r') {
      row.push(field);
      field = '';
      closed = false;
      if (c !== ',') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        if (row.some((v) => v.length)) rows.push(row);
        row = [];
      }
      continue;
    }
    if (closed) throw Error('Unexpected text after a closing quote.');
    field += c;
  }
  if (quoted) throw Error('A quoted field is unfinished.');
  if (field || row.length) {
    row.push(field);
    if (row.some((v) => v.length)) rows.push(row);
  }
  const headers = rows.shift();
  if (!headers || headers.join(',') !== HEADERS.join(','))
    throw Error('Use the exact columns from the downloadable template.');
  if (rows.length < 1 || rows.length > 50) throw Error('Stage 1–50 rows per batch.');
  return rows.map((cells, index) => {
    if (cells.length !== headers.length)
      throw Error('Row ' + (index + 2) + ' has the wrong number of columns.');
    const v = Object.fromEntries(headers.map((h, i) => [h, cells[i]!.trim()]));
    const changes: Record<string, unknown> = {};
    if (v.programmeName) changes.programmeName = v.programmeName;
    if (v.mode) changes.mode = v.mode;
    if (v.feeItemId)
      changes.fees = [
        {
          feeItemId: v.feeItemId,
          amountMinor: v.amountMinor === 'unknown' || !v.amountMinor ? null : v.amountMinor,
          status: v.feeStatus,
        },
      ];
    return {
      offeringId: v.offeringId,
      baseVersion: v.baseVersion,
      changes,
      evidenceId: v.evidenceId,
      reason: v.reason,
    };
  });
}
