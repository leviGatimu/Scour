'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { OfferingRecord } from '@/domain/catalogue';
import type { Claim, Membership, Proposal, ProposalChanges, ReviewedEvidence } from '@/domain/operator';
import { operatorRequest } from '@/lib/operator-api';
import { Button } from '../ui/button';
import { EmptyState, LinkTabs, Stepper } from '../ui/data';
import { Icon } from '../ui/icon';
import { Notice } from '../ui/notice';
import { Pill } from '../ui/pill';

export interface WorkspaceData {
  userId: string;
  claims: Claim[];
  memberships: Membership[];
  proposals: Proposal[];
  evidence: ReviewedEvidence[];
  truncated: boolean;
}

export type WorkspaceTab = 'claims' | 'changes' | 'history';

const field = 'min-h-11 w-full px-3 py-2 text-sm';
const panel = 'grid gap-4 rounded-[20px] border border-line bg-field p-5 md:p-6';
const PROPOSAL_TONE: Record<string, 'neutral' | 'warn' | 'ok' | 'stop'> = {
  draft: 'neutral',
  submitted: 'warn',
  returned: 'stop',
  approved: 'ok',
  rejected: 'stop',
};

/**
 * Claims (S01), profile and fee proposals (S03/S04) and submission history (S05) as link tabs, so each view
 * has its own URL. Drafts never change public facts; publication is a separate reviewed step.
 */
export function Workspace({
  initial,
  records,
  tab,
}: {
  initial: WorkspaceData;
  records: OfferingRecord[];
  tab: WorkspaceTab | null;
}) {
  const [data, setData] = useState(initial);
  const [selected, setSelected] = useState('');
  const [claimSchool, setClaimSchool] = useState('');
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
  const ownClaims = data.claims.filter((c) => c.applicant_id === data.userId);
  const ownProposals = data.proposals.filter((p) => p.author_id === data.userId);
  const active: WorkspaceTab = tab ?? (permitted.length ? 'changes' : 'claims');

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

  const needsAssignment = (
    <Notice tone="info">An approved school assignment is required before drafting changes.</Notice>
  );

  return (
    <div className="grid gap-6">
      <LinkTabs
        label="School access views"
        tabs={[
          {
            href: '/workspace?tab=claims',
            label: 'Claims',
            current: active === 'claims',
            count: ownClaims.length,
          },
          { href: '/workspace?tab=changes', label: 'Propose changes', current: active === 'changes' },
          {
            href: '/workspace?tab=history',
            label: 'Submission history',
            current: active === 'history',
            count: ownProposals.length,
          },
        ]}
      />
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

      {active === 'claims' && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <form
            className={panel}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void perform(
                () =>
                  operatorRequest('claims', {
                    institutionId: f.get('institution'),
                    campusId: f.get('campus') || null,
                    role: f.get('role'),
                    authorityNote: f.get('note'),
                  }),
                'Claim submitted for independent authority review. No edit access has been granted.',
              );
            }}
          >
            <div>
              <h2 className="text-xl">Claim your school</h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Choose the exact institution and describe your role. Scour confirms your authority through an
                official contact it obtains itself. Use fictional details in this demonstration.
              </p>
            </div>
            <label className="grid gap-1 text-sm font-bold">
              Institution
              <select
                name="institution"
                className={field}
                required
                defaultValue=""
                onChange={(e) => setClaimSchool(e.target.value)}
              >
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
              <select
                key={claimSchool}
                name="campus"
                className={field}
                defaultValue=""
                disabled={!claimSchool}
              >
                <option value="">All campuses of this institution</option>
                {[
                  ...new Map(
                    records
                      .filter((r) => r.institution.id === claimSchool)
                      .map((r) => [r.campus.id, r.campus]),
                  ).values(),
                ].map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} only
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Your institutional role
              <input name="role" required minLength={5} maxLength={500} className={field} />
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Authority confirmation information
              <textarea name="note" required minLength={10} maxLength={2000} rows={3} className={field} />
            </label>
            <Button type="submit" variant="primary" disabled={busy} className="w-fit">
              Submit claim
            </Button>
          </form>

          <section className={panel} aria-labelledby="authority-h">
            <h2 id="authority-h" className="text-xl">
              Your authority
            </h2>
            {ownClaims.length === 0 ? (
              <p className="text-sm text-muted">No claims submitted yet.</p>
            ) : (
              <ul className="grid gap-4">
                {ownClaims.map((c) => (
                  <li
                    key={c.id}
                    className="grid gap-3 rounded-[14px] border border-line bg-surface p-4 text-sm"
                  >
                    <p className="font-heading text-base font-black">
                      {schools.find((s) => s.id === c.institution_id)?.name ?? 'Institution'}
                    </p>
                    <Stepper
                      label="Claim progress"
                      steps={[
                        { label: 'Submitted', state: 'done' },
                        { label: 'Scour review', state: c.status === 'pending' ? 'current' : 'done' },
                        {
                          label: c.status === 'rejected' ? 'Not approved' : 'Access granted',
                          state:
                            c.status === 'approved' ? 'done' : c.status === 'rejected' ? 'stopped' : 'todo',
                        },
                      ]}
                    />
                    <p className="text-xs text-muted">Status: {c.status}</p>
                    {c.decision_reason && <p>Reviewer: {c.decision_reason}</p>}
                  </li>
                ))}
              </ul>
            )}
            {permitted.length === 0 ? (
              needsAssignment
            ) : (
              <p className="text-sm">
                {permitted.length} offering(s) currently assigned to you.{' '}
                <Link href="/workspace?tab=changes" className="font-bold text-teal-dark underline">
                  Propose a change
                </Link>
              </p>
            )}
          </section>
        </div>
      )}

      {active === 'changes' && (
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
          <div>
            <h2 className="text-xl">Propose a reviewed change</h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Drafts are private. Submitted changes become public only after an independent reviewer approves
              them with evidence.
            </p>
          </div>
          {permitted.length === 0 ? (
            needsAssignment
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
              {edit && (
                <Notice title={`Continuing a ${edit.status} proposal`}>
                  {edit.decision_reason
                    ? `Reviewer: ${edit.decision_reason}`
                    : 'Your saved draft is loaded below.'}
                </Notice>
              )}
              {record && (
                <>
                  <p className="text-xs text-muted">
                    Published institution version {record.institution.version}; proposal base version{' '}
                    {edit?.base_version ?? record.institution.version}. Fee currency and recurrence remain
                    those of each published fee item.
                  </p>
                  <fieldset className="grid gap-4 rounded-[14px] border border-line p-4 sm:grid-cols-2">
                    <legend className="px-1 text-sm font-extrabold">Profile facts</legend>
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
                  </fieldset>
                  <fieldset className="grid gap-3 rounded-[14px] border border-line p-4">
                    <legend className="px-1 text-sm font-extrabold">Fee changes (optional)</legend>
                    <p className="text-xs text-muted">
                      Leave unchanged fields blank. Enter exact minor units (RWF uses whole francs) or the
                      word unknown. Missing charges are never zero.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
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
                    </div>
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
                  <div className="flex flex-wrap gap-2 border-t border-line pt-4">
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
          <p className="text-xs text-muted">
            Publication changes facts and versions together. A newer published version requires reconciliation
            before an older proposal can be approved.
          </p>
        </form>
      )}

      {active === 'history' &&
        (ownProposals.length === 0 ? (
          <EmptyState
            title="No drafts or proposals yet"
            action={{ href: '/workspace?tab=changes', label: 'Propose a change' }}
          >
            Each proposal you save or submit appears here with its review status and the reviewer&apos;s
            reason.
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {ownProposals.map((p) => (
              <li key={p.id} className="grid gap-2 rounded-[18px] border border-line bg-field p-5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-heading text-base font-black">
                    {records.find((r) => r.offeringId === p.offering_id)?.institution.name ?? 'Offering'}
                  </p>
                  <Pill tone={PROPOSAL_TONE[p.status] ?? 'neutral'}>{p.status}</Pill>
                </div>
                <p className="leading-6">{p.reason}</p>
                <p className="text-xs text-muted">
                  Base version {p.base_version} · Updated {new Date(p.updated_at).toLocaleDateString('en-GB')}
                </p>
                {p.decision_reason && <p>Review: {p.decision_reason}</p>}
                {['draft', 'returned'].includes(p.status) && (
                  <Link
                    href="/workspace?tab=changes"
                    onClick={() => {
                      setSelected(p.offering_id);
                      setEdit(p);
                    }}
                    className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-bold text-teal-dark underline-offset-4 hover:underline"
                  >
                    Continue draft <Icon name="arrow" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
