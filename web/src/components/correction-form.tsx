'use client';
import { useState } from 'react';
import { operatorRequest } from '@/lib/operator-api';
import { Button, ButtonLink } from './ui/button';
import { SelectField, TextArea } from './ui/form';
import { Notice } from './ui/notice';

const FACTS = [
  { value: 'fees', label: 'Fees or compulsory charges' },
  { value: 'programme', label: 'Programme or study mode' },
  { value: 'location', label: 'Campus location' },
  { value: 'contact', label: 'Official contact' },
  { value: 'other', label: 'Another published fact' },
];

/** Correction report. The receipt reference is shown only after the server has stored the report. */
export function CorrectionForm({ offeringId }: { offeringId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  if (reference)
    return (
      <div className="grid max-w-2xl gap-4">
        <Notice title="Report received" role="status">
          Reference <strong>{reference}</strong>. A reviewer will check it against sources. Public facts have
          not been changed by this report.
        </Notice>
        <ButtonLink href="/schools" className="w-fit">
          Back to schools
        </ButtonLink>
      </div>
    );
  return (
    <form
      className="grid max-w-2xl gap-5 rounded-[20px] border border-line bg-field p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError('');
        try {
          const r = await operatorRequest<{ reference: string }>('corrections', {
            offeringId,
            fact: f.get('fact'),
            description: f.get('description'),
            sourceNote: f.get('source') || null,
          });
          setReference(r.reference);
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Report failed. Your input is kept.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <Notice>
        Describe the published fact that needs checking. Learner names, grades, identity documents and private
        contact details are not needed; please leave them out.
      </Notice>
      <SelectField label="Affected fact" name="fact" required options={FACTS} />
      <TextArea
        label="What needs correction?"
        name="description"
        required
        minLength={10}
        maxLength={2000}
        rows={4}
      />
      <TextArea
        label="Supporting public source or explanation"
        optional
        name="source"
        maxLength={1000}
        rows={2}
      />
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      <Button type="submit" variant="primary" disabled={busy} className="w-fit">
        {busy ? 'Sending report…' : 'Submit correction report'}
      </Button>
    </form>
  );
}
