'use client';
import { useState } from 'react';
import type { OfferingRecord } from '@/domain/catalogue';
import type { ImportBatch, ImportRow } from '@/domain/operations-records';
import { operatorRequest } from '@/lib/operator-api';
import { Button } from '../ui/button';
import { Notice } from '../ui/notice';
type Batch = ImportBatch;
type Row = ImportRow;
export function Imports({
  records,
  initial,
}: {
  records: OfferingRecord[];
  initial: { batches: Batch[]; rows: Row[] };
}) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const schools = [...new Map(records.map((r) => [r.institution.id, r.institution])).values()];
  async function action(body: unknown) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await operatorRequest('imports', body);
      setData(await operatorRequest('imports'));
      setMessage('Batch recorded. Public facts stay unchanged until independent review.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed. Your input is kept.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-6">
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {message && <Notice role="status">{message}</Notice>}
      <form
        className="grid gap-4 rounded-[18px] border border-line bg-field p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void action({
            action: 'stage_csv',
            institutionId: f.get('institution'),
            sourceNote: f.get('source'),
            csv: f.get('csv'),
          });
        }}
      >
        <h2 className="text-xl">Stage permitted changes</h2>
        <p className="text-sm text-muted">
          Use this for existing offering and fee updates. Every row needs a current published version,
          applicable reviewed evidence and a reason. New institutions require a separate identity/source
          review. Stage up to 50 rows; invalid or duplicate rows are held for correction.
        </p>
        <a href="/import-template.csv" download className="font-bold text-teal-dark underline">
          Download CSV column template
        </a>
        <label className="grid gap-1 text-sm font-bold">
          Institution
          <select name="institution" required defaultValue="" className="min-h-11 px-3">
            <option value="" disabled>
              Choose an institution
            </option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Source and permission notes
          <textarea name="source" rows={2} required minLength={10} maxLength={2000} className="px-3 py-2" />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Paste CSV, including the template header
          <textarea name="csv" required rows={7} maxLength={12000} className="px-3 py-2 font-mono text-xs" />
        </label>
        <Button type="submit" variant="primary" disabled={busy}>
          Validate and stage
        </Button>
      </form>
      <details className="rounded-[12px] border border-line p-4">
        <summary className="min-h-11 cursor-pointer font-bold">
          Published identifiers for preparing the batch
        </summary>
        <div className="relative overflow-x-auto">
          <table className="min-w-[720px] text-left text-xs">
            <caption className="sr-only">Offering and evidence identifiers</caption>
            <thead>
              <tr>
                <th className="p-2">Institution and offering</th>
                <th className="p-2">Offering ID</th>
                <th className="p-2">Base version</th>
                <th className="p-2">Evidence reference</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.offeringId} className="border-t border-line">
                  <td className="p-2">
                    {r.institution.name} · {r.programmeName}
                  </td>
                  <td className="p-2">{r.offeringId}</td>
                  <td className="p-2">{r.institution.version}</td>
                  <td className="p-2">{r.institution.identityEvidence?.id ?? 'No evidence'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <section className="grid gap-4">
        <h2 className="text-xl">Staged batches</h2>
        {!data.batches.length && (
          <p className="text-sm text-muted">No batches visible within your current authority.</p>
        )}
        {data.batches.map((b) => {
          const rows = data.rows.filter((r) => r.batch_id === b.id);
          const invalid = rows.some((r) => !!r.validation_error);
          return (
            <article key={b.id} className="grid min-w-0 gap-3 rounded-[18px] border border-line bg-field p-5">
              <h3 className="text-lg">Batch · {b.status}</h3>
              <p className="text-sm">{b.source_note}</p>
              <ul className="grid gap-2 text-sm">
                {rows.map((r) => (
                  <li key={r.id} className="rounded-[12px] bg-soft p-3">
                    Row {r.row_number}:{' '}
                    {r.validation_error ??
                      (r.proposal_id ? 'Submitted for independent review' : 'Validated for staging')}
                    {r.validation_error && (
                      <p className="mt-1 text-xs">
                        Correct the source row and stage a new batch; this batch cannot be submitted.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {b.status === 'staged' && (
                <Button
                  variant="primary"
                  disabled={busy || invalid}
                  onClick={() => action({ action: 'submit', batchId: b.id })}
                >
                  Submit staged batch for independent review
                </Button>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
