'use client';
import { useState } from 'react';
import { operatorRequest } from '@/lib/operator-api';
import { Button } from '../ui/button';
import { Notice } from '../ui/notice';
import type { CorrectionReport } from '@/domain/operations-records';
type Report = CorrectionReport;
export function Corrections({ initial }: { initial: Report[] }) {
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  return (
    <div className="grid gap-4 py-8">
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {message && <Notice role="status">{message}</Notice>}
      <p className="text-sm text-muted">
        Only reports within your MFA-verified review assignments are visible. A report never publishes a
        change itself.
      </p>
      {!rows.length && <Notice>No correction reports in your authorised queue.</Notice>}
      {rows.map((r) => (
        <form
          key={r.id}
          className="grid gap-3 rounded-[18px] border border-line bg-field p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError('');
            setMessage('');
            try {
              await operatorRequest('review/corrections', {
                id: r.id,
                status: f.get('status'),
                reason: f.get('reason'),
              });
              const d = await operatorRequest<{ reports: Report[] }>('review/corrections');
              setRows(d.reports);
              setMessage('Correction review recorded. Use a reviewed proposal to change public facts.');
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Review failed.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2 className="text-xl">
            {r.fact_reference} · {r.status}
          </h2>
          <p className="text-sm">{r.description}</p>
          {r.source_note && <p className="text-sm">Source supplied: {r.source_note}</p>}
          <p className="break-all text-xs text-muted">
            Reference {r.id} · Offering {r.offering_id}
          </p>
          {r.decision_reason && <p className="text-sm">Review: {r.decision_reason}</p>}
          {r.status !== 'closed' && (
            <>
              <label className="grid gap-1 text-sm font-bold">
                Review status
                <select name="status" className="min-h-11 px-3">
                  <option value="reviewing">Under review</option>
                  <option value="closed">Close with reason</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">
                Evidence and decision reason
                <textarea
                  name="reason"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={2}
                  className="px-3 py-2"
                />
              </label>
              <Button type="submit" disabled={busy}>
                Record triage decision
              </Button>
            </>
          )}
        </form>
      ))}
    </div>
  );
}
