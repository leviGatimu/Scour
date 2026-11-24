import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { Panel } from '@/components/ui/data';
import { InvoiceView } from '@/components/commission/invoice-view';
import { CreditForm, PrintButton, ResolveDispute } from '@/components/commission/invoice-actions';
import { requireStaff } from '@/server/auth/staff';
import type { InvoiceJson } from '@/domain/commission';

export const metadata: Metadata = { title: 'Invoice' };

export default async function InvoiceDetail({ params }: PageProps<'/admin/commission/invoices/[id]'>) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const returnTo = `/admin/commission/invoices/${id.data}`;
  const { db, account, stepUp } = await requireStaff(returnTo);
  const finance = account.staffRoles.includes('finance');
  if (!finance && !account.staffRoles.includes('referral_reviewer'))
    return <PermissionNeeded task="invoices" who="Invoices are for commission and finance staff." />;
  const crumbs = [{ label: 'Commission and invoices', href: '/admin/commission' }];
  if (stepUp)
    return (
      <>
        <TaskHeading title="Invoice" crumbs={crumbs} />
        <StepUpNeeded returnTo={returnTo} />
      </>
    );
  const { data, error } = await db.rpc('invoice_detail', { p_invoice: id.data });
  if (error || !data) notFound();
  const invoice = data as unknown as InvoiceJson;
  const open = invoice.disputes.filter((d) => d.status === 'open');
  return (
    <>
      <TaskHeading title={`Invoice ${invoice.number}`} crumbs={crumbs} actions={<PrintButton />} />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <InvoiceView invoice={invoice} />
        <aside className="grid gap-5 self-start print:hidden">
          <Panel title="Disputes">
            {invoice.disputes.length === 0 ? (
              <p className="text-sm text-muted">The school has not disputed this invoice.</p>
            ) : (
              <ul className="grid gap-3 text-sm">
                {invoice.disputes.map((d) => (
                  <li key={d.id} className="grid gap-2 rounded-[12px] border border-line p-3">
                    <p className="font-bold">{d.status === 'open' ? 'Open dispute' : 'Resolved'}</p>
                    <p>{d.reason}</p>
                    {d.resolution && <p className="text-muted">Resolution: {d.resolution}</p>}
                    {finance && d.status === 'open' && <ResolveDispute disputeId={d.id} />}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {finance && invoice.status !== 'void' && (
            <Panel title="Credit note or refund">
              {open.length > 0 && (
                <p className="text-xs text-muted">Resolve the dispute and record any credit it requires.</p>
              )}
              <CreditForm invoiceId={invoice.id} />
            </Panel>
          )}
        </aside>
      </div>
    </>
  );
}
