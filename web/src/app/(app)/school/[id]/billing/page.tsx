import type { Metadata } from 'next';
import Link from 'next/link';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded } from '@/components/workspace/denied';
import { EmptyState, ScrollTable, StatusPill } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { requireSchool } from '@/server/auth/school';
import { INVOICE_STATUS, formatMinor, type InvoiceJson } from '@/domain/commission';

export const metadata: Metadata = { title: 'Billing' };

export default async function SchoolBilling({ params }: PageProps<'/school/[id]/billing'>) {
  const { id } = await params;
  const { db, institutionId, allowed } = await requireSchool(id, 'billing');
  if (!allowed)
    return (
      <PermissionNeeded
        task="billing"
        who="Billing is available to school members with billing permission."
      />
    );
  const { data, error } = await db.rpc('school_billing', { p_institution: institutionId });
  const invoices = (data as InvoiceJson[] | null) ?? [];
  return (
    <>
      <TaskHeading
        title="Billing"
        description="Commission invoices for enrolments Scour introduced and reviewed under your agreement. Families never pay these."
      />
      <div className="mb-6">
        <Notice title="How payment is recorded">
          Payment is recorded only after Scour verifies your transfer. Marking, printing or downloading this
          page is not proof of payment.
        </Notice>
      </div>
      {error ? (
        <Notice tone="error" role="alert">
          Billing could not be loaded. Reload the page to try again.
        </Notice>
      ) : invoices.length === 0 ? (
        <EmptyState title="No invoices">
          Invoices appear here only for approved commissions under a signed agreement.
        </EmptyState>
      ) : (
        <ScrollTable caption="Your invoices">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Status</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Due</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link
                    href={`/school/${institutionId}/billing/${i.id}`}
                    className="font-bold text-teal-dark underline-offset-2 hover:underline"
                  >
                    {i.number}
                  </Link>
                  {i.synthetic && (
                    <span className="block text-xs text-muted">Synthetic, not a real invoice</span>
                  )}
                </td>
                <td>
                  <StatusPill map={INVOICE_STATUS} value={i.status} />
                </td>
                <td className="whitespace-nowrap">{formatMinor(i.totalMinor, i.currency)}</td>
                <td className="whitespace-nowrap">{formatMinor(i.paidMinor, i.currency)}</td>
                <td className="whitespace-nowrap">{formatMinor(i.balanceMinor, i.currency)}</td>
                <td className="whitespace-nowrap">{i.dueOn}</td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
      )}
    </>
  );
}
