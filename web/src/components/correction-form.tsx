'use client';
import { useState } from 'react';
import { operatorRequest } from '@/lib/operator-api';
import { Button, ButtonLink } from './ui/button';
import { Notice } from './ui/notice';
export function CorrectionForm({ offeringId }: { offeringId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  return reference ? (
    <div className="grid gap-4">
      <Notice title="Report received" role="status">
        Reference: {reference}. A reviewer will check this report. Public facts have not been changed.
      </Notice>
      <ButtonLink href="/schools">Return to schools</ButtonLink>
    </div>
  ) : (
    <form
      className="grid max-w-xl gap-4 rounded-[18px] border border-line bg-field p-5"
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
      <p className="text-sm text-muted">
        Describe the school fact that needs checking. Learner names, grades, identity documents and private
        contact details are unnecessary.
      </p>
      <label className="grid gap-1 text-sm font-bold">
        Affected fact
        <select name="fact" required className="min-h-11 px-3">
          <option value="fees">Fees or compulsory charges</option>
          <option value="programme">Programme or study mode</option>
          <option value="location">Campus location</option>
          <option value="contact">Official contact</option>
          <option value="other">Another published fact</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm font-bold">
        What needs correction?
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={2000}
          rows={4}
          className="px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        Supporting public source or explanation (optional)
        <textarea name="source" maxLength={1000} rows={2} className="px-3 py-2" />
      </label>
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Sending report…' : 'Submit correction report'}
      </Button>
    </form>
  );
}
