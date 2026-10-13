'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { OfferingRecord } from '@/domain/catalogue';
import type { Claim, Membership, Proposal, ProposalChanges, ReviewedEvidence } from '@/domain/operator';
import { operatorRequest } from '@/lib/operator-api';
import { Button, ButtonLink } from '../ui/button';
import { Notice } from '../ui/notice';
export interface WorkspaceData {
  userId: string;
  claims: Claim[];
  memberships: Membership[];
  proposals: Proposal[];
  evidence: ReviewedEvidence[];
  truncated: boolean;
}
const field = 'min-h-11 w-full px-3 py-2 text-sm';
const panel = 'grid gap-4 rounded-[18px] border border-line bg-field p-5';
export function Workspace({ initial, records }: { initial: WorkspaceData; records: OfferingRecord[] }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [selected, setSelected] = useState('');
  const [claimSchool,setClaimSchool]=useState('');
  const [edit, setEdit] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const permitted = records.filter((r) =>
    data.memberships.some(
      (m) =>
        m.user_id === data.userId &&
        !m.revoked_at &&
        m.institution_id === r.institution.id &&
        (!m.campus_id || m.campus_id === r.campus.id),
    ),
  );
  const record = permitted.find((r) => r.offeringId === selected);
  const schools = [...new Map(records.map((r) => [r.institution.id, r.institution])).values()];
  async function perform(fn: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await fn();
      const fresh = await operatorRequest<WorkspaceData>('workspace');
      setData(fresh);
      if (
        result &&
        typeof result === 'object' &&
        'status' in result &&
        result.status === 'draft' &&
        'id' in result
      )
        setEdit(fresh.proposals.find((p) => p.id === result.id) ?? null);
      if (result && typeof result === 'object' && 'status' in result && result.status === 'submitted')
        setEdit(null);
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed. Retry.');
    } finally {
      setBusy(false);
    }
  }
  const ownClaims = data.claims.filter((c) => c.applicant_id === data.userId);
  const ownProposals = data.proposals.filter((p) => p.author_id === data.userId);
  return (
    <div className="grid gap-6 py-8">
      <nav aria-label="School workspace" className="flex flex-wrap gap-2">
        <ButtonLink href="/workspace">School workspace</ButtonLink>
        <ButtonLink href="/review">Review workspace</ButtonLink>
        <ButtonLink href="/security">Two-factor authentication</ButtonLink>
        <Button
          onClick={() =>
            perform(async () => {
              await operatorRequest('auth', { action: 'sign_out' });
              router.push('/sign-in');
              router.refresh();
            }, 'Signed out.')
          }
          disabled={busy}
        >
          Sign out
        </Button>
      </nav>
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {message && <Notice role="status">{message}</Notice>}
      {data.truncated && (
        <Notice tone="warn">
          Only the latest 100 records are shown. Older records remain in the database.
        </Notice>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form
          className={panel}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void perform(
              () =>
                operatorRequest('claims', {
                  institutionId: f.get('institution'),
                  campusId: f.get('campus')||null,
                  role: f.get('role'),
                  authorityNote: f.get('note'),
                }),
              'Claim submitted for independent authority review. No edit access has been granted.',
            );
          }}
        >
          <h2 className="text-2xl">Claim your school page</h2>
          <p className="text-sm text-muted">
            Choose the exact institution. Include your role and how a reviewer can independently confirm your
            authority. Use fictional details in this demonstration.
          </p>
          <label className="grid gap-1 text-sm font-bold">
            Institution
            <select name="institution" className={field} required defaultValue="" onChange={e=>setClaimSchool(e.target.value)}>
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
            Campus authority scope
            <select key={claimSchool} name="campus" className={field} defaultValue="" disabled={!claimSchool}><option value="">All campuses of this institution</option>{[...new Map(records.filter(r=>r.institution.id===claimSchool).map(r=>[r.campus.id,r.campus])).values()].map(c=><option key={c.id} value={c.id}>{c.name} only</option>)}</select>
          </label><label className="grid gap-1 text-sm font-bold">
            Your institutional role
            <input name="role" required minLength={5} maxLength={500} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Authority confirmation information
            <textarea name="note" required minLength={10} maxLength={2000} rows={3} className={field} />
          </label>
          <Button type="submit" variant="primary" disabled={busy}>
            Submit claim
          </Button>
        </form>
        <section className={panel}>
          <h2 className="text-2xl">Your authority</h2>
          {ownClaims.length === 0 ? (
            <p className="text-sm text-muted">No claims submitted yet.</p>
          ) : (
            <ul className="grid gap-3">
              {ownClaims.map((c) => (
                <li key={c.id} className="rounded-[12px] bg-soft p-3 text-sm">
                  <p className="font-bold">
                    {schools.find((s) => s.id === c.institution_id)?.name ?? c.institution_id}
                  </p>
                  <p>Status: {c.status}</p>
                  {c.decision_reason && <p>Reviewer: {c.decision_reason}</p>}
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm">
            {permitted.length} offering(s) currently assigned to you. Revoked assignments grant no access.
          </p>
        </section>
      </div>
      <form
        className={panel}
        key={edit?.id ?? selected ?? 'new'}
        onSubmit={(e) => {
          e.preventDefault();
          if (!record) return;
          const f = new FormData(e.currentTarget);
          const changes: ProposalChanges = {};
          if (f.get('programme')) changes.programmeName = String(f.get('programme'));
          if (f.get('mode')) changes.mode = String(f.get('mode')) as ProposalChanges['mode'];
          const fees =
            record.period?.feeItems.flatMap((fee) => {
              const value = String(f.get('fee-' + fee.id) ?? '').trim();
              if (value === '') return [];
              return [
                {
                  feeItemId: fee.id,
                  amountMinor: value === 'unknown' ? null : value,
                  status: value === 'unknown' ? ('unknown' as const) : ('supported' as const),
                },
              ];
            }) ?? [];
          if (fees.length) changes.fees = fees;
          const submit = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit';
          void perform(
            () =>
              operatorRequest('proposals', {
                id: edit?.id ?? null,
                institutionId: record.institution.id,
                offeringId: record.offeringId,
                baseVersion: edit?.base_version ?? record.institution.version,
                changes,
                evidenceId: f.get('evidence'),
                reason: f.get('reason'),
                submit,
              }),
            submit
              ? 'Submitted. Public facts stay unchanged until an independent reviewer approves.'
              : 'Draft saved. Public facts stay unchanged.',
          );
        }}
      >
        <h2 className="text-2xl">Propose a reviewed change</h2>
        {permitted.length === 0 ? (
          <Notice tone="info">An approved school assignment is required before drafting changes.</Notice>
        ) : (
          <>
            <label className="grid gap-1 text-sm font-bold">
              Assigned campus and offering
              <select
                className={field}
                value={selected}
                required
                onChange={(e) => {
                  setSelected(e.target.value);
                  setEdit(null);
                }}
              >
                <option value="">Choose an assigned option</option>
                {permitted.map((r) => (
                  <option key={r.offeringId} value={r.offeringId}>
                    {r.institution.name} · {r.campus.name} · {r.programmeName}
                  </option>
                ))}
              </select>
            </label>
            {record && (
              <>
                <p className="text-sm text-muted">
                  Published institution version {record.institution.version}; proposal base version{' '}
                  {edit?.base_version ?? record.institution.version}. Fee currency and recurrence remain those
                  of each published fee item.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm font-bold">
                    New programme name (optional)
                    <input
                      name="programme"
                      className={field}
                      minLength={2}
                      maxLength={200}
                      defaultValue={edit?.changes.programmeName ?? ''}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-bold">
                    New study mode (optional)
                    <select name="mode" className={field} defaultValue={edit?.changes.mode ?? ''}>
                      <option value="">Keep published mode</option>
                      <option value="day">Day</option>
                      <option value="boarding">Boarding</option>
                      <option value="day_and_boarding">Day and boarding</option>
                    </select>
                  </label>
                </div>
                <fieldset className="grid gap-3">
                  <legend className="mb-2 font-bold">Fee changes (optional)</legend>
                  <p className="text-xs text-muted">
                    Leave unchanged fields blank. Enter exact minor units (RWF uses whole francs) or the word
                    unknown. Missing charges are never zero.
                  </p>
                  {record.period?.feeItems.map((f) => (
                    <label key={f.id} className="grid gap-1 text-sm">
                      {f.label} · {f.currency} · {f.recurrence}
                      <input
                        name={'fee-' + f.id}
                        className={field}
                        maxLength={18}
                        pattern="([0-9]{1,18}|unknown)"
                        defaultValue={
                          edit?.changes.fees?.find((x) => x.feeItemId === f.id)?.amountMinor ??
                          (edit?.changes.fees?.find((x) => x.feeItemId === f.id)?.status === 'unknown'
                            ? 'unknown'
                            : '')
                        }
                      />
                    </label>
                  ))}
                </fieldset>
                <label className="grid gap-1 text-sm font-bold">
                  Applicable reviewed evidence
                  <select
                    name="evidence"
                    required
                    className={field}
                    defaultValue={edit?.evidence_id ?? record.institution.identityEvidence?.id ?? ''}
                  >
                    <option value="">Choose evidence</option>
                    {data.evidence
                      .filter((e) => e.institution_id === record.institution.id)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.summary} · reviewed {e.reviewed_on}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Reason and applicability
                  <textarea
                    name="reason"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={3}
                    className={field}
                    defaultValue={edit?.reason ?? ''}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" name="intent" value="draft" disabled={busy}>
                    Save draft
                  </Button>
                  <Button type="submit" name="intent" value="submit" variant="primary" disabled={busy}>
                    Submit for review
                  </Button>
                  {edit && <Button onClick={() => setEdit(null)}>Start a new proposal</Button>}
                </div>
              </>
            )}
          </>
        )}
      </form>
      <section className={panel}>
        <h2 className="text-2xl">Submission history</h2>
        {ownProposals.length === 0 ? (
          <p className="text-sm text-muted">No drafts or proposals yet.</p>
        ) : (
          <ul className="grid gap-4">
            {ownProposals.map((p) => (
              <li key={p.id} className="rounded-[12px] border border-line p-4 text-sm">
                <p className="font-bold">
                  {records.find((r) => r.offeringId === p.offering_id)?.institution.name ?? p.offering_id} ·{' '}
                  {p.status}
                </p>
                <p>{p.reason}</p>
                <p className="text-xs text-muted">
                  Base version {p.base_version} · Updated {new Date(p.updated_at).toLocaleDateString('en-GB')}
                </p>
                {p.decision_reason && <p>Review: {p.decision_reason}</p>}
                {['draft', 'returned'].includes(p.status) && (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      setSelected(p.offering_id);
                      setEdit(p);
                    }}
                  >
                    Continue draft
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-muted">
        Publication changes facts and versions together. A newer published version requires reconciliation
        before an older proposal can be approved.
      </p>
    </div>
  );
}
