'use client';
import { Button } from '../ui/button';
import { SelectField, TextArea, TextField } from '../ui/form';
import { ActionForm, str } from './action-form';

export function PrintButton() {
  return (
    <Button onClick={() => window.print()} className="print:hidden">
      Print or save statement
    </Button>
  );
}

export function CreditForm({ invoiceId }: { invoiceId: string }) {
  return (
    <ActionForm
      path="commission"
      submitLabel="Record credit or refund"
      success="Recorded. Earlier payments and items are kept."
      variant="secondary"
      build={(f, key) => ({
        action: 'credit',
        invoiceId,
        kind: str(f, 'kind'),
        amountMinor: str(f, 'amount'),
        reason: str(f, 'reason'),
        idempotencyKey: key,
      })}
    >
      <SelectField
        label="Type"
        name="kind"
        required
        options={[
          { value: 'credit_note', label: 'Credit note (reduces what is owed)' },
          { value: 'refund', label: 'Refund (returns money already paid)' },
        ]}
      />
      <TextField label="Amount (RWF)" name="amount" required inputMode="numeric" pattern="[0-9]{1,15}" />
      <TextArea label="Reason" name="reason" required minLength={10} maxLength={2000} />
    </ActionForm>
  );
}

export function ResolveDispute({ disputeId }: { disputeId: string }) {
  return (
    <ActionForm
      path="commission"
      submitLabel="Resolve dispute"
      success="Dispute resolved."
      variant="secondary"
      build={(f) => ({ action: 'resolve_dispute', disputeId, resolution: str(f, 'resolution') })}
    >
      <TextArea
        label="Resolution"
        name="resolution"
        required
        minLength={10}
        maxLength={2000}
        hint="Say what was decided. Use a credit note separately if the amount changes."
      />
    </ActionForm>
  );
}

export function DisputeInvoice({ invoiceId }: { invoiceId: string }) {
  return (
    <ActionForm
      path={`invoices/${invoiceId}/disputes`}
      submitLabel="Dispute this invoice"
      success="Dispute sent to Scour finance. The invoice shows as disputed until it is resolved."
      variant="secondary"
      build={(f) => ({ reason: str(f, 'reason') })}
    >
      <TextArea
        label="What is wrong with this invoice?"
        name="reason"
        required
        minLength={10}
        maxLength={2000}
        hint="For example: the learner applied before the introduction, or did not start."
      />
    </ActionForm>
  );
}
