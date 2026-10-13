'use client';
import { useState } from 'react';
import type { OfferingRecord } from '@/domain/catalogue';
import { operatorRequest } from '@/lib/operator-api';
import { Button, ButtonLink } from '../ui/button';
import { Notice } from '../ui/notice';
import type { WorkspaceData } from './workspace';
const field = 'min-h-11 w-full px-3 py-2 text-sm';
export function Review({ initial, records }: { initial: WorkspaceData; records: OfferingRecord[] }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function decide(path: string, body: unknown) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await operatorRequest(path, body);
      setData(await operatorRequest<WorkspaceData>('workspace'));
      setMessage('Decision recorded with its audit trail.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Decision failed. Retry.');
    } finally {
      setBusy(false);
    }
  }
  const claims = data.claims.filter((c) => c.applicant_id !== data.userId && c.status === 'pending');
  const proposals = data.proposals.filter((p) => p.author_id !== data.userId && p.status === 'submitted');
  return (
    <div className="grid gap-6 py-8">
      <nav aria-label="Review workspace" className="flex flex-wrap gap-2">
        <ButtonLink href="/workspace">School workspace</ButtonLink>
        <ButtonLink href="/security">Two-factor authentication</ButtonLink>
        <ButtonLink href="/review/corrections">Corrections</ButtonLink>
        <ButtonLink href="/review/evidence">Record reviewed evidence</ButtonLink>
        <ButtonLink href="/imports">Import staging</ButtonLink>
      </nav>
      <Notice title="Independent authority and MFA required">
        This queue shows only institutions assigned to your reviewer account after two-factor verification.
        Personal claims and your own proposals cannot be approved by you. Empty queues may mean no assignment
        or MFA is still required.
      </Notice>
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {message && <Notice role="status">{message}</Notice>}
      <section className="grid gap-4">
        <h2 className="text-2xl">Authority claims</h2>
        {!claims.length && <p className="text-sm text-muted">No pending claims in your authorised queue.</p>}
        {claims.map((c) => (
          <form
            key={c.id}
            className="grid gap-3 rounded-[18px] border border-line bg-field p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void decide('review/claims', {
                id: c.id,
                approve: (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'approve',
                reason: f.get('reason'),
                independentCheck: f.get('check'),
              });
            }}
          >
            <h3 className="text-xl">
              {records.find((r) => r.institution.id === c.institution_id)?.institution.name ??
                c.institution_id}
            </h3>
            <p className="text-sm">Requested authority: {c.campus_id?(records.find(r=>r.campus.id===c.campus_id)?.campus.name??c.campus_id)+' only':'All campuses of this institution'}</p><p className="text-sm">Claimed role: {c.role_description}</p>
            <p className="text-sm">Applicant information: {c.authority_note}</p>
            <label className="grid gap-1 text-sm font-bold">
              Independent confirmation and source
              <textarea name="check" required minLength={10} maxLength={2000} rows={2} className={field} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Claim decision reason
              <textarea name="reason" required minLength={10} maxLength={2000} rows={2} className={field} />
            </label>
            <div className="flex gap-2">
              <Button type="submit" value="approve" variant="primary" disabled={busy}>
                Approve authority
              </Button>
              <Button type="submit" value="reject" disabled={busy}>
                Reject claim
              </Button>
            </div>
          </form>
        ))}
      </section>
      <section className="grid gap-4">
        <h2 className="text-2xl">Changes awaiting review</h2>
        {!proposals.length && (
          <p className="text-sm text-muted">No submitted proposals in your authorised queue.</p>
        )}
        {proposals.map((p) => {
          const r = records.find((r) => r.offeringId === p.offering_id);
          return (
            <form
              key={p.id}
              className="grid min-w-0 gap-3 rounded-[18px] border border-line bg-field p-5"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void decide('review/proposals', {
                  id: p.id,
                  decision: (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value'),
                  reason: f.get('reason'),
                });
              }}
            >
              <h3 className="text-xl">{r?.institution.name ?? p.institution_id}</h3>
              <p className="text-sm">
                {r?.campus.name} · Proposal base {p.base_version} · Current institution version{' '}
                {r?.institution.version ?? 'unavailable'}
              </p>
              <p className="text-sm">Reason: {p.reason}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[12px] bg-soft p-3">
                  <h4 className="text-sm">Published facts</h4>
                  <dl className="text-sm">
                    <dt>Programme</dt>
                    <dd>{r?.programmeName}</dd>
                    <dt>Mode</dt>
                    <dd>{r?.mode}</dd>
                  </dl>
                </div>
                <div className="rounded-[12px] bg-cream p-3">
                  <h4 className="text-sm">Proposed changes</h4>
                  <p className="text-sm">
                    {p.changes.programmeName && 'Programme: ' + p.changes.programmeName}
                  </p>
                  <p className="text-sm">{p.changes.mode && 'Mode: ' + p.changes.mode}</p>
                  {p.changes.fees?.map((f) => (
                    <p key={f.feeItemId} className="break-words text-sm">
                      {r?.period?.feeItems.find((x) => x.id === f.feeItemId)?.label ?? f.feeItemId}:{' '}
                      {r?.period?.feeItems.find((x) => x.id === f.feeItemId)?.amountMinor ?? 'unknown'} →{' '}
                      {f.amountMinor ?? 'unknown'} minor units · {f.status}
                    </p>
                  ))}
                </div>
              </div>
              <div className="rounded-[12px] border border-line p-3">
                <h4 className="text-sm">Applicable evidence</h4>
                {data.evidence
                  .filter((e) => e.id === p.evidence_id)
                  .map((e) => (
                    <div key={e.id} className="text-sm">
                      <p>
                        {e.title} · {e.rights}
                      </p>
                      <p>{e.summary}</p>
                      <p>
                        Reviewed {e.reviewed_on} · review due {e.review_due_on ?? 'not specified'}
                      </p>
                    </div>
                  ))}
                {!data.evidence.some((e) => e.id === p.evidence_id) && (
                  <p className="text-sm">
                    Evidence is no longer current; approval requires a reconciled proposal.
                  </p>
                )}
                <p className="break-all text-xs text-muted">Reference: {p.evidence_id}</p>
              </div>
              {r && (
                <ButtonLink href={`/schools/${r.institution.slug}?offering=${r.offeringId}#sources`}>
                  Inspect current facts and evidence
                </ButtonLink>
              )}
              <label className="grid gap-1 text-sm font-bold">
                Publication decision reason
                <textarea name="reason" required minLength={10} maxLength={2000} rows={2} className={field} />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" value="approve" variant="primary" disabled={busy}>
                  Approve and publish
                </Button>
                <Button type="submit" value="return" disabled={busy}>
                  Return for correction
                </Button>
                <Button type="submit" value="reject" disabled={busy}>
                  Reject proposal
                </Button>
              </div>
            </form>
          );
        })}
      </section>
      <section className="grid gap-3">
        <h2 className="text-2xl">Approved school assignments</h2>
        {data.memberships
          .filter((m) => m.user_id !== data.userId && !m.revoked_at)
          .map((m) => (
            <form
              key={m.user_id + m.institution_id}
              className="grid gap-3 rounded-[12px] border border-line p-4"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void decide('memberships/revoke', {
                  userId: m.user_id,
                  institutionId: m.institution_id,
                  reason: f.get('reason'),
                });
              }}
            >
              <p className="break-all text-sm">
                {records.find((r) => r.institution.id === m.institution_id)?.institution.name} · Account{' '}
                {m.user_id}
              </p>
              <label className="grid gap-1 text-sm font-bold">
                Revocation reason
                <input name="reason" minLength={10} maxLength={2000} required className={field} />
              </label>
              <Button type="submit" disabled={busy}>
                Revoke assignment
              </Button>
            </form>
          ))}
      </section>
    </div>
  );
}
