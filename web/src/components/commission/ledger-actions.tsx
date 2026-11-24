'use client';
import { useMemo, useState } from 'react';
import { formatMinor } from '@/domain/commission';
import { Checkbox, SelectField, TextArea, TextField } from '../ui/form';
import { Notice } from '../ui/notice';
import { ActionForm, ConfirmAction, str, strOrNull } from './action-form';

/** Approve a commission for a reviewed eligible enrolment. Percentage terms need the collected tuition basis. */
export function ApproveForm({ referralId, feeBasis }: { referralId: string; feeBasis: string }) {
  return (
    <ActionForm
      path="commission"
      submitLabel="Approve commission"
      success="Commission approved with its calculation saved."
      build={(f, key) => ({
        action: 'approve',
        referralId,
        eligibleTuitionMinor: feeBasis === 'percentage' ? strOrNull(f, 'tuition') : null,
        reason: str(f, 'reason'),
        idempotencyKey: key,
      })}
    >
      {feeBasis === 'percentage' && (
        <TextField
          label="Eligible tuition actually collected (RWF)"
          name="tuition"
          inputMode="numeric"
          pattern="[0-9]{1,15}"
          required
          hint="Whole francs, from the school's evidence. Unknown tuition blocks a percentage commission."
        />
      )}
      <TextArea label="Reason and evidence checked" name="reason" required minLength={10} maxLength={2000} />
    </ActionForm>
  );
}

export function EntitlementActions({
  entitlementId,
  invoiced,
}: {
  entitlementId: string;
  invoiced: boolean;
}) {
  if (invoiced)
    return <p className="text-xs text-muted">Invoiced. Corrections now use a credit note on the invoice.</p>;
  return (
    <div className="grid gap-3">
      <details className="rounded-[12px] border border-line p-3">
        <summary className="cursor-pointer text-sm font-bold">Adjust amount</summary>
        <div className="mt-3">
          <ActionForm
            path="commission"
            submitLabel="Record adjustment"
            success="Adjustment recorded; the original calculation is unchanged."
            variant="secondary"
            build={(f, key) => ({
              action: 'adjust',
              entitlementId,
              amountMinor: str(f, 'amount'),
              reason: str(f, 'reason'),
              idempotencyKey: key,
            })}
          >
            <TextField
              label="Change (RWF)"
              name="amount"
              required
              pattern="-?[0-9]{1,15}"
              hint="Use a minus sign to reduce, for example -5000."
            />
            <TextArea label="Reason" name="reason" required minLength={10} maxLength={2000} />
          </ActionForm>
        </div>
      </details>
      <ConfirmAction
        label="Void commission"
        title="Void this commission?"
        impact="It will not be invoiced. The approval and its calculation stay in the history. Use this only when the approval was wrong."
        confirmLabel="Void commission"
        path="commission"
        build={(reason) => ({ action: 'void', entitlementId, reason })}
        success="Commission voided."
      />
    </div>
  );
}

export interface Invoiceable {
  id: string;
  institutionId: string;
  institutionName: string;
  netMinor: string;
  currency: string;
}

/** Invoices approved, uninvoiced commissions of one school. Disabled when billing is not enabled. */
export function IssueInvoiceForm({
  items,
  billingEnabled,
}: {
  items: Invoiceable[];
  billingEnabled: boolean;
}) {
  const schools = useMemo(
    () => [...new Map(items.map((i) => [i.institutionId, i.institutionName])).entries()],
    [items],
  );
  const [school, setSchool] = useState(schools[0]?.[0] ?? '');
  const [due] = useState(() => new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10));
  if (!billingEnabled)
    return (
      <Notice tone="warn" title="Invoicing is switched off">
        Commission billing is not enabled for this production catalogue. It stays off until signed agreements
        and an approved collection process exist.
      </Notice>
    );
  if (items.length === 0)
    return <p className="text-sm text-muted">No approved commissions are waiting to be invoiced.</p>;
  return (
    <ActionForm
      path="commission"
      submitLabel="Issue invoice"
      success="Invoice issued."
      build={(f, key) => ({
        action: 'issue_invoice',
        institutionId: school,
        entitlementIds: f.getAll('entitlement').map(String),
        dueOn: str(f, 'dueOn'),
        idempotencyKey: key,
      })}
    >
      <SelectField
        label="School"
        name="school"
        value={school}
        onChange={(e) => setSchool(e.target.value)}
        options={schools.map(([value, label]) => ({ value, label }))}
      />
      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold">Commissions to include</legend>
        {items
          .filter((i) => i.institutionId === school)
          .map((i) => (
            <Checkbox
              key={i.id}
              name="entitlement"
              value={i.id}
              defaultChecked
              label={`${formatMinor(i.netMinor, i.currency)} · commission ${i.id.slice(0, 8)}`}
            />
          ))}
      </fieldset>
      <TextField label="Due date" name="dueOn" type="date" required defaultValue={due} />
    </ActionForm>
  );
}

export function ReceiptForm({ schools }: { schools: { id: string; name: string }[] }) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  return (
    <ActionForm
      path="commission"
      submitLabel="Record receipt"
      success="Receipt recorded. Another finance user must verify it before it can pay an invoice."
      build={(f) => ({
        action: 'record_receipt',
        institutionId: str(f, 'institutionId'),
        reference: str(f, 'reference'),
        amountMinor: str(f, 'amount'),
        currency: 'RWF',
        receivedOn: str(f, 'receivedOn'),
        evidence: str(f, 'evidence'),
      })}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          label="Paying school"
          name="institutionId"
          required
          placeholder="Choose a school"
          options={schools.map((s) => ({ value: s.id, label: s.name }))}
        />
        <TextField
          label="Bank or payment reference"
          name="reference"
          required
          minLength={3}
          maxLength={120}
        />
        <TextField
          label="Amount received (RWF)"
          name="amount"
          required
          inputMode="numeric"
          pattern="[0-9]{1,15}"
        />
        <TextField
          label="Received on"
          name="receivedOn"
          type="date"
          required
          max={today}
          defaultValue={today}
        />
      </div>
      <TextArea
        label="Evidence checked"
        name="evidence"
        required
        minLength={10}
        maxLength={1000}
        hint="For example: statement line, date and account. A school's claim alone is not evidence."
      />
    </ActionForm>
  );
}

export function VerifyReceipt({ receiptId }: { receiptId: string }) {
  return (
    <ActionForm
      path="commission"
      submitLabel="Record verification"
      success="Verification recorded."
      variant="secondary"
      build={(f) => ({
        action: 'verify_receipt',
        receiptId,
        accept: str(f, 'accept') === 'yes',
        reason: str(f, 'reason'),
      })}
    >
      <SelectField
        label="Result"
        name="accept"
        required
        options={[
          { value: 'yes', label: 'Verified against the bank record' },
          { value: 'no', label: 'Rejected: not found or does not match' },
        ]}
      />
      <TextArea label="What you checked" name="reason" required minLength={10} maxLength={2000} />
    </ActionForm>
  );
}

export function AllocateReceipt({
  receiptId,
  unallocatedMinor,
  invoices,
}: {
  receiptId: string;
  unallocatedMinor: string;
  invoices: { id: string; number: string; balanceMinor: string; currency: string }[];
}) {
  if (invoices.length === 0)
    return <p className="text-xs text-muted">This school has no invoice with a balance.</p>;
  return (
    <ActionForm
      path="commission"
      submitLabel="Allocate payment"
      success="Payment allocated."
      variant="secondary"
      build={(f, key) => ({
        action: 'allocate',
        receiptId,
        invoiceId: str(f, 'invoiceId'),
        amountMinor: str(f, 'amount'),
        idempotencyKey: key,
      })}
    >
      <SelectField
        label="Invoice"
        name="invoiceId"
        required
        options={invoices.map((i) => ({
          value: i.id,
          label: `${i.number}: ${formatMinor(i.balanceMinor, i.currency)} outstanding`,
        }))}
      />
      <TextField
        label="Amount to allocate (RWF)"
        name="amount"
        required
        inputMode="numeric"
        pattern="[0-9]{1,15}"
        hint={`Up to ${formatMinor(unallocatedMinor)} unallocated on this receipt, and no more than the invoice balance.`}
      />
    </ActionForm>
  );
}
