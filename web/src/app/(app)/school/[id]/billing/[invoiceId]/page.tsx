import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded } from '@/components/workspace/denied';
import { Panel } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { InvoiceView } from '@/components/commission/invoice-view';
import { DisputeInvoice, PrintButton } from '@/components/commission/invoice-actions';
import { requireSchool } from '@/server/auth/school';
import type { InvoiceJson } from '@/domain/commission';

export const metadata: Metadata = { title: 'Invoice' };

export default async function SchoolInvoice({ params }: PageProps<'/school/[id]/billing/[invoiceId]'>) {
  const { id, invoiceId } = await params;
  const { db, institutionId, allowed } = await requireSchool(id, 'billing');
  if (!allowed)
    return (
      <PermissionNeeded
        task="billing"
        who="Billing is available to school members with billing permission."
      />
    );
  if (!/^[0-9a-f-]{36}$/.test(invoiceId)) notFound();
  const { data, error } = await db.rpc('invoice_detail', { p_invoice: invoiceId });
  const invoice = data as unknown as InvoiceJson | null;
  // The route's school must own the invoice; otherwise it is simply not found here.
  if (error || !invoice || invoice.institutionId !== institutionId) notFound();
  const open = invoice.disputes.some((d) => d.status === 'open');
  return (
    <>
      <TaskHeading
        title={`Invoice ${invoice.number}`}
        crumbs={[{ label: 'Billing', href: `/school/${institutionId}/billing` }]}
        actions={<PrintButton />}
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <InvoiceView invoice={invoice} />
        <aside className="grid gap-5 self-start print:hidden">
          <Notice>
            Payment is recorded only after Scour verifies your transfer. Marking or downloading this page is
            not payment proof.
          </Notice>
          <Panel title="Disagree with this invoice?">
            {invoice.disputes.map((d) => (
              <div key={d.id} className="rounded-[12px] border border-line p-3 text-sm">
                <p className="font-bold">
                  {d.status === 'open' ? 'Your dispute is open' : 'Dispute resolved'}
                </p>
                <p>{d.reason}</p>
                {d.resolution && <p className="text-muted">Scour finance: {d.resolution}</p>}
              </div>
            ))}
            {open ? (
              <p className="text-sm text-muted">
                Scour finance will review your dispute and record its decision here.
              </p>
            ) : (
              invoice.status !== 'void' && <DisputeInvoice invoiceId={invoice.id} />
            )}
          </Panel>
        </aside>
      </div>
    </>
  );
}
