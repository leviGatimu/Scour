'use client';
import { useState } from 'react';
import { operatorRequest } from '@/lib/operator-api';
import { Button, ButtonLink } from '../ui/button';
import { Notice } from '../ui/notice';
export function Security({
  initial,
}: {
  initial: { aal: string; factors: { id: string; status: string }[] };
}) {
  const [factorId, setFactorId] = useState(initial.factors.find((f) => f.status === 'verified')?.id ?? '');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(initial.aal === 'aal2');
  async function enroll() {
    setBusy(true);
    setError('');
    try {
      const d = await operatorRequest<{ factorId: string; secret: string }>('auth', { action: 'mfa_enroll' });
      setFactorId(d.factorId);
      setSecret(d.secret);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Setup failed.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid max-w-xl gap-4 py-8">
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {verified ? (
        <>
          <Notice role="status">
            Two-factor authentication verified for this session. Assigned reviewer actions are now available.
          </Notice>
          <ButtonLink href="/review">Open review queue</ButtonLink>
        </>
      ) : (
        <>
          <p className="text-sm">
            Reviewer decisions require a current authenticator code as well as the password. A reviewer
            assignment must be provisioned independently.
          </p>
          {!factorId && (
            <Button variant="primary" disabled={busy} onClick={enroll}>
              Set up authenticator
            </Button>
          )}
          {secret && (
            <div className="rounded-[12px] border border-line bg-field p-4">
              <p className="text-sm">
                In your authenticator app, add a time-based account named Scour and enter this setup key. Keep
                it private.
              </p>
              <code className="mt-2 block break-all text-sm">{secret}</code>
            </div>
          )}
          {factorId && (
            <form
              className="grid gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setBusy(true);
                setError('');
                try {
                  await operatorRequest('auth', { action: 'mfa_verify', factorId, code: f.get('code') });
                  setSecret('');
                  setVerified(true);
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Verification failed.');
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label className="grid gap-1 font-bold">
                Current six-digit code
                <input
                  name="code"
                  required
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="min-h-11 px-3"
                />
              </label>
              <Button type="submit" variant="primary" disabled={busy}>
                Verify authenticator
              </Button>
            </form>
          )}
        </>
      )}
      <ButtonLink href="/workspace">Return to school workspace</ButtonLink>
    </div>
  );
}
