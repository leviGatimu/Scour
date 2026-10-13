'use client';
import { useState } from 'react';
import { operatorRequest } from '@/lib/operator-api';
import { Button, ButtonLink } from '../ui/button';
import { Notice } from '../ui/notice';
export function Evidence({ schools }: { schools: { id: string; name: string }[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  return (
    <div className="grid max-w-2xl gap-4 py-8">
      <Notice title="Scope, source rights and two-factor verification required">
        Record only evidence you have independently reviewed. Source references and permission notes remain in
        the private audit trail. Public summaries must contain no personal information. This local catalogue
        accepts synthetic evidence only.
      </Notice>
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {message && <Notice role="status">{message}</Notice>}
      <form
        className="grid gap-4 rounded-[18px] border border-line bg-field p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setError('');
          setMessage('');
          try {
            const d = await operatorRequest<{ id: string }>('review/evidence', {
              institutionId: f.get('institution'),
              title: f.get('title'),
              summary: f.get('summary'),
              observed: f.get('observed'),
              effectiveFrom: f.get('from') || null,
              effectiveTo: f.get('to') || null,
              reviewDue: f.get('due'),
              sourceReference: f.get('reference'),
              permissionNote: f.get('permission'),
            });
            setMessage(
              'Evidence recorded privately. Assigned school authors can select reference ' +
                d.id +
                ' for a proposal. It becomes public only when used by a reviewed publication.',
            );
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Evidence could not be recorded. Your input is kept.');
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="grid gap-1 text-sm font-bold">
          Institution
          <select name="institution" required defaultValue="" className="min-h-11 px-3">
            <option value="" disabled>
              Choose your assigned institution
            </option>
            {schools.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Public source title
          <input name="title" required minLength={2} maxLength={300} className="min-h-11 px-3" />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Public evidence summary
          <textarea name="summary" required minLength={10} maxLength={2000} rows={3} className="px-3 py-2" />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Private source reference
          <input name="reference" required minLength={5} maxLength={500} className="min-h-11 px-3" />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Private permission and review notes
          <textarea
            name="permission"
            required
            minLength={10}
            maxLength={2000}
            rows={3}
            className="px-3 py-2"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ['observed', 'Observed on', true],
            ['due', 'Review due on', true],
            ['from', 'Effective from', false],
            ['to', 'Effective to', false],
          ].map(([name, label, required]) => (
            <label key={String(name)} className="grid gap-1 text-sm font-bold">
              {String(label)}
              <input name={String(name)} type="date" required={Boolean(required)} className="min-h-11 px-3" />
            </label>
          ))}
        </div>
        <Button type="submit" variant="primary" disabled={busy}>
          Record reviewed evidence
        </Button>
      </form>
      <ButtonLink href="/review">Return to review queue</ButtonLink>
    </div>
  );
}
