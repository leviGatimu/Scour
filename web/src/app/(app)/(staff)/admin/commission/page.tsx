import type { Metadata } from 'next';
import Link from 'next/link';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { EmptyState, Panel, ScrollTable, StatusPill } from '@/components/ui/data';
import { QueryTabs } from '@/components/ui/query-tabs';
import { Notice } from '@/components/ui/notice';
import {
  AllocateReceipt,
  ApproveForm,
  EntitlementActions,
  IssueInvoiceForm,
  ReceiptForm,
  VerifyReceipt,
} from '@/components/commission/ledger-actions';
import { requireStaff } from '@/server/auth/staff';
import { INVOICE_STATUS, RECEIPT_STATUS, formatMinor, type InvoiceJson } from '@/domain/commission';

export const metadata: Metadata = { title: 'Commission and invoices' };

interface Ledger {
  billingEnabled: boolean;
  awaitingApproval: {
    referralId: string;
    institutionId: string;
    institutionName: string;
    programme: string;
    intake: string;
    feeBasis: string;
    currency: string;
    agreementVersion: number;
    agreementReference: string;
  }[];
  entitlements: {
    id: string;
    referralId: string;
    institutionId: string;
    institutionName: string;
    basis: string;
    calculatedMinor: string;
    netMinor: string;
    currency: string;
    status: string;
    invoiced: boolean;
    createdAt: string;
  }[];
  invoices: InvoiceJson[];
  receipts: {
    id: string;
    institutionId: string;
    reference: string;
    amountMinor: string;
    currency: string;
    receivedOn: string;
    status: string;
    recordedBy: string;
    verifiedBy: string | null;
    unallocatedMinor: string;
  }[];
}

export default async function Commission({ searchParams }: PageProps<'/admin/commission'>) {
  const tab = (await searchParams).tab;
  const { db, account, user, stepUp } = await requireStaff('/admin/commission');
  const reviewer = account.staffRoles.includes('referral_reviewer');
  const finance = account.staffRoles.includes('finance');
  if (!reviewer && !finance)
    return (
      <PermissionNeeded
        task="commission administration"
        who="This is for commission reviewers and finance staff."
      />
    );
  const heading = (
    <TaskHeading
      title="Commission and invoices"
      description="Commission approval, invoicing and payment reconciliation are separate steps, each recorded with the person and reason. Nothing here collects money from families."
    />
  );
  if (stepUp)
    return (
      <>
        {heading}
        <StepUpNeeded returnTo="/admin/commission" />
      </>
    );
  const { data, error } = await db.rpc('commission_ledger');
  if (error || !data)
    return (
      <>
        {heading}
        <Notice tone="error" role="alert">
          The ledger could not be loaded. Reload the page to try again.
        </Notice>
      </>
    );
  const l = data as unknown as Ledger;
  const schoolNames = new Map<string, string>();
  for (const e of l.entitlements) schoolNames.set(e.institutionId, e.institutionName);
  for (const i of l.invoices) schoolNames.set(i.institutionId, i.institutionName);
  for (const a of l.awaitingApproval) schoolNames.set(a.institutionId, a.institutionName);
  const { data: allSchools } = await db.from('institutions').select('id,name').order('name').limit(500);
  const openInvoices = l.invoices.filter((i) => BigInt(i.balanceMinor) > 0n && i.status !== 'void');
  return (
    <>
      {heading}
      <QueryTabs
        label="Commission tasks"
        basePath="/admin/commission"
        active={typeof tab === 'string' ? tab : undefined}
        sections={[
          {
            id: 'awaiting',
            label: 'Awaiting decision',
            count: l.awaitingApproval.length,
            content: (
              <Panel title="Eligible enrolments awaiting a commission decision">
                {!reviewer && (
                  <p className="text-sm text-muted">
                    Commission reviewers approve these. Finance can see them.
                  </p>
                )}
                {l.awaitingApproval.length === 0 ? (
                  <EmptyState title="Nothing to approve">
                    Enrolments appear here after a referral reviewer confirms them and the introduction was
                    accepted.
                  </EmptyState>
                ) : (
                  <ul className="grid gap-4">
                    {l.awaitingApproval.map((a) => (
                      <li key={a.referralId} className="grid gap-3 rounded-[14px] border border-line p-4">
                        <div>
                          <p className="font-bold">
                            {a.institutionName} · {a.programme} · {a.intake}
                          </p>
                          <p className="text-xs text-muted">
                            Terms {a.agreementReference} v{a.agreementVersion} ·{' '}
                            {a.feeBasis === 'fixed' ? 'fixed fee' : 'percentage of collected tuition'} ·{' '}
                            <Link
                              href={`/admin/referral-reviews/${a.referralId}`}
                              className="font-bold text-teal-dark underline"
                            >
                              Review evidence
                            </Link>
                          </p>
                        </div>
                        {reviewer && <ApproveForm referralId={a.referralId} feeBasis={a.feeBasis} />}
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            ),
          },
          {
            id: 'approved',
            label: 'Approved commissions',
            count: l.entitlements.filter((e) => e.status === 'approved' && !e.invoiced).length,
            content: (
              <Panel title="Approved commissions">
                {l.entitlements.length === 0 ? (
                  <p className="text-sm text-muted">No commissions approved yet.</p>
                ) : (
                  <ScrollTable caption="Approved commissions">
                    <thead>
                      <tr>
                        <th>School</th>
                        <th>Calculated</th>
                        <th>Net after adjustments</th>
                        <th>Status</th>
                        {reviewer && <th>Corrections</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {l.entitlements.map((e) => (
                        <tr key={e.id}>
                          <td>
                            {e.institutionName}
                            <span className="block text-xs text-muted">
                              {e.basis === 'fixed' ? 'Fixed fee' : 'Percentage'} ·{' '}
                              {new Date(e.createdAt).toLocaleDateString('en-GB')}
                            </span>
                          </td>
                          <td className="whitespace-nowrap">{formatMinor(e.calculatedMinor, e.currency)}</td>
                          <td className="whitespace-nowrap">{formatMinor(e.netMinor, e.currency)}</td>
                          <td>
                            {e.status === 'void'
                              ? 'Void'
                              : e.invoiced
                                ? 'Invoiced'
                                : 'Approved, not invoiced'}
                          </td>
                          {reviewer && (
                            <td className="min-w-[240px]">
                              {e.status === 'void' ? (
                                '—'
                              ) : (
                                <EntitlementActions entitlementId={e.id} invoiced={e.invoiced} />
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </ScrollTable>
                )}
              </Panel>
            ),
          },
          {
            id: 'invoice',
            label: 'Issue an invoice',
            content: (
              <Panel title="Issue an invoice">
                {finance ? (
                  <IssueInvoiceForm
                    billingEnabled={l.billingEnabled}
                    items={l.entitlements
                      .filter((e) => e.status === 'approved' && !e.invoiced && BigInt(e.netMinor) > 0n)
                      .map((e) => ({
                        id: e.id,
                        institutionId: e.institutionId,
                        institutionName: e.institutionName,
                        netMinor: e.netMinor,
                        currency: e.currency,
                      }))}
                  />
                ) : (
                  <p className="text-sm text-muted">Finance staff issue invoices.</p>
                )}
              </Panel>
            ),
          },
          {
            id: 'invoices',
            label: 'Invoices',
            count: openInvoices.length,
            content: (
              <Panel title="Invoices">
                {l.invoices.length === 0 ? (
                  <p className="text-sm text-muted">No invoices issued.</p>
                ) : (
                  <ScrollTable caption="Invoices">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>School</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th>Balance</th>
                        <th>Due</th>
                      </tr>
                    </thead>
                    <tbody>
                      {l.invoices.map((i) => (
                        <tr key={i.id}>
                          <td>
                            <Link
                              href={`/admin/commission/invoices/${i.id}`}
                              className="font-bold text-teal-dark underline-offset-2 hover:underline"
                            >
                              {i.number}
                            </Link>
                          </td>
                          <td>{i.institutionName}</td>
                          <td>
                            <StatusPill map={INVOICE_STATUS} value={i.status} />
                          </td>
                          <td className="whitespace-nowrap">{formatMinor(i.totalMinor, i.currency)}</td>
                          <td className="whitespace-nowrap">{formatMinor(i.balanceMinor, i.currency)}</td>
                          <td className="whitespace-nowrap">{i.dueOn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </ScrollTable>
                )}
              </Panel>
            ),
          },
          {
            id: 'receipts',
            label: 'Payment receipts',
            count: l.receipts.filter((r) => r.status === 'recorded').length,
            content: (
              <Panel title="Payment receipts">
                <p className="text-sm text-muted">
                  A receipt pays an invoice only after a second finance user verifies it against the bank
                  record. A school saying it paid, or a downloaded statement, is not payment evidence.
                </p>
                {l.receipts.length > 0 && (
                  <ul className="grid gap-4">
                    {l.receipts.map((r) => (
                      <li key={r.id} className="grid gap-3 rounded-[14px] border border-line p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold">
                            {r.reference} · {formatMinor(r.amountMinor, r.currency)}
                          </p>
                          <StatusPill map={RECEIPT_STATUS} value={r.status} />
                        </div>
                        <p className="text-xs text-muted">
                          {schoolNames.get(r.institutionId) ??
                            (allSchools ?? []).find((s) => s.id === r.institutionId)?.name ??
                            'School'}{' '}
                          · received {r.receivedOn} · {formatMinor(r.unallocatedMinor, r.currency)}{' '}
                          unallocated
                        </p>
                        {finance &&
                          r.status === 'recorded' &&
                          (r.recordedBy === user.id ? (
                            <p className="text-sm text-warn-ink">
                              You recorded this; another finance user must verify it.
                            </p>
                          ) : (
                            <VerifyReceipt receiptId={r.id} />
                          ))}
                        {finance && r.status === 'verified' && BigInt(r.unallocatedMinor) > 0n && (
                          <AllocateReceipt
                            receiptId={r.id}
                            unallocatedMinor={r.unallocatedMinor}
                            invoices={openInvoices
                              .filter((i) => i.institutionId === r.institutionId && i.currency === r.currency)
                              .map((i) => ({
                                id: i.id,
                                number: i.number,
                                balanceMinor: i.balanceMinor,
                                currency: i.currency,
                              }))}
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {finance && (
                  <details className="rounded-[12px] border border-line p-4">
                    <summary className="cursor-pointer text-sm font-bold">Record a payment receipt</summary>
                    <div className="mt-4">
                      <ReceiptForm schools={allSchools ?? []} />
                    </div>
                  </details>
                )}
              </Panel>
            ),
          },
        ]}
      />
    </>
  );
}
