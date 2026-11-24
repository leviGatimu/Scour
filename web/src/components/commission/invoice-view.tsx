import { Facts, Panel, ScrollTable, StatusPill } from '../ui/data';
import { INVOICE_STATUS, formatMinor, type InvoiceJson } from '@/domain/commission';
import { formatDate } from '@/lib/format';

/** Invoice statement shared by finance and the school. Learner names appear only in the school's data. */
export function InvoiceView({ invoice: i }: { invoice: InvoiceJson }) {
  const money = (v: string) => formatMinor(v, i.currency);
  return (
    <div className="grid gap-5" id="statement">
      {i.synthetic && (
        <p className="rounded-[10px] border-2 border-dashed border-stop-ink px-4 py-2 text-center text-sm font-extrabold tracking-wide text-stop-ink">
          SYNTHETIC — not a real invoice
        </p>
      )}
      <Panel title={`Invoice ${i.number}`}>
        <div className="flex flex-wrap gap-2">
          <StatusPill map={INVOICE_STATUS} value={i.status} />
        </div>
        <Facts
          items={[
            { label: 'School', value: i.institutionName },
            { label: 'Issued', value: formatDate(i.issuedOn) },
            { label: 'Due', value: formatDate(i.dueOn) },
            { label: 'Total', value: money(i.totalMinor) },
            { label: 'Credited', value: money(i.creditedMinor) },
            { label: 'Paid (verified receipts)', value: money(i.paidMinor) },
            { label: 'Balance outstanding', value: <strong>{money(i.balanceMinor)}</strong> },
          ]}
        />
      </Panel>
      <ScrollTable caption="Invoice items">
        <thead>
          <tr>
            <th>Enrolment</th>
            <th>Programme and intake</th>
            <th>Basis</th>
            <th className="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {i.items.map((it) => (
            <tr key={it.entitlementId}>
              <td>{it.learner ?? `Introduction ${it.referralId.slice(0, 8)}`}</td>
              <td>
                {it.programme} · {it.intake}
              </td>
              <td>{it.basis === 'fixed' ? 'Fixed fee' : 'Percentage'}</td>
              <td className="text-right whitespace-nowrap">{money(it.amountMinor)}</td>
            </tr>
          ))}
        </tbody>
      </ScrollTable>
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Payments">
          {i.payments.length === 0 ? (
            <p className="text-sm text-muted">No verified payment has been allocated.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {i.payments.map((p, n) => (
                <li key={n}>
                  {money(p.amountMinor)} from receipt {p.receiptReference} ·{' '}
                  {new Date(p.at).toLocaleDateString('en-GB')}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Credits and refunds">
          {i.credits.length === 0 ? (
            <p className="text-sm text-muted">None.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {i.credits.map((c, n) => (
                <li key={n}>
                  <strong>{c.kind === 'refund' ? 'Refund' : 'Credit note'}</strong> {money(c.amountMinor)} ·{' '}
                  {new Date(c.at).toLocaleDateString('en-GB')}
                  <span className="block text-muted">{c.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
