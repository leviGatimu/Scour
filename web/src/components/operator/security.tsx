'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { describeTask } from '@/lib/task-label';
import { Button, ButtonLink } from '../ui/button';
import { Stepper } from '../ui/data';
import { ErrorSummary, TextField } from '../ui/form';
import { Icon } from '../ui/icon';
import { Notice } from '../ui/notice';

/**
 * Authenticator setup and per-session verification through the existing auth API. Verifying raises this
 * session to aal2; it never grants a staff role.
 */
export function Security({
  initial,
  next,
}: {
  initial: { aal: string; factors: { id: string; status: string }[] };
  next: string;
}) {
  const router = useRouter();
  const [factorId, setFactorId] = useState(initial.factors.find((f) => f.status === 'verified')?.id ?? '');
  const [secret, setSecret] = useState('');
  const [verified, setVerified] = useState(initial.aal === 'aal2');
  const enrol = useAction();
  const verify = useAction();
  const hasFactor = initial.factors.some((f) => f.status === 'verified');

  if (verified)
    return (
      <div className="grid gap-4">
        <Notice role="status" title="Two-factor authentication verified for this session">
          Staff actions your roles allow are now available until you sign out or the session ends.
        </Notice>
        {next !== '/account' && (
          <ButtonLink href={next} variant="teal" className="w-fit">
            {describeTask(next)} <Icon name="arrow" />
          </ButtonLink>
        )}
      </div>
    );

  return (
    <div className="grid gap-6">
      <Stepper
        label="Authenticator steps"
        steps={[
          { label: 'Add Scour to your authenticator app', state: factorId ? 'done' : 'current' },
          { label: 'Enter the current six-digit code', state: factorId ? 'current' : 'todo' },
        ]}
      />
      {enrol.failure && <ErrorSummary message={enrol.failure.message} />}
      {!factorId && (
        <div className="grid gap-3">
          <p className="text-sm leading-6">
            Use any time-based authenticator app. You will add a private setup key once; after that, each new
            session asks for the current code.
          </p>
          <Button
            variant="primary"
            className="w-fit"
            disabled={enrol.busy}
            onClick={async () => {
              const d = await enrol.run(() =>
                callApi<{ factorId: string; secret: string }>('auth', { body: { action: 'mfa_enroll' } }),
              );
              if (d) {
                setFactorId(d.factorId);
                setSecret(d.secret);
              }
            }}
          >
            {enrol.busy ? 'Preparing…' : 'Set up authenticator'}
          </Button>
        </div>
      )}
      {secret && (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <p className="text-sm leading-6">
            In your authenticator app, add a time-based account named <strong>Scour</strong> and enter this
            setup key. Keep it private; it is shown only now.
          </p>
          <code className="mt-2 block rounded-[8px] bg-soft px-3 py-2 font-mono text-sm break-all">
            {secret}
          </code>
        </div>
      )}
      {factorId && (
        <form
          className="grid max-w-sm gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const done = await verify.run(() =>
              callApi('auth', { body: { action: 'mfa_verify', factorId, code: f.get('code') } }),
            );
            if (done) {
              setSecret('');
              setVerified(true);
              router.refresh();
            }
          }}
        >
          {verify.failure && <ErrorSummary message={verify.failure.message} />}
          <TextField
            label="Current six-digit code"
            name="code"
            required
            pattern="[0-9]{6}"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            hint={hasFactor ? 'Open your authenticator app and enter the code shown for Scour.' : undefined}
          />
          <Button type="submit" variant="primary" disabled={verify.busy}>
            {verify.busy ? 'Checking…' : 'Verify authenticator'}
          </Button>
        </form>
      )}
    </div>
  );
}
