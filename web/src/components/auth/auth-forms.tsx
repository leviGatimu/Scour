'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { clearIntent, rememberIntent } from '@/lib/intent';
import { Button } from '../ui/button';
import { ErrorSummary, PasswordField, TextField } from '../ui/form';
import { Icon } from '../ui/icon';
import { Notice } from '../ui/notice';

const link = 'font-bold text-teal-dark underline-offset-4 hover:underline';

function withNext(path: string, next: string) {
  return next && next !== '/account' ? `${path}?next=${encodeURIComponent(next)}` : path;
}

export function SignInForm({ next, notice }: { next: string; notice?: string }) {
  const router = useRouter();
  const { run, busy, failure } = useAction();
  const [email, setEmail] = useState('');
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const done = await run(() =>
          callApi('auth', {
            body: { action: 'sign_in', email: f.get('email'), password: f.get('password') },
          }),
        );
        if (done) {
          router.replace(next);
          router.refresh();
        }
      }}
    >
      {notice && <Notice role="status">{notice}</Notice>}
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      {failure?.code === 'email_not_confirmed' && (
        <Link href={`/verify-email?email=${encodeURIComponent(email)}`} className={`text-sm ${link}`}>
          Send a new confirmation link
        </Link>
      )}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={254}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <div className="grid gap-1.5">
        <PasswordField autoComplete="current-password" />
        <Link href="/forgot-password" className={`justify-self-end text-xs ${link}`}>
          Forgotten your password?
        </Link>
      </div>
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="border-t border-line pt-4 text-center text-sm text-muted">
        New to Scour?{' '}
        <Link href={withNext('/sign-up', next)} className={link}>
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm({ next, open, task }: { next: string; open: boolean; task: string | null }) {
  const router = useRouter();
  const { run, busy, failure } = useAction();
  const [sentTo, setSentTo] = useState('');
  if (!open)
    return (
      <div className="grid gap-3">
        <Notice tone="info" title="Accounts are not open yet">
          School search and comparison are free without an account. Registration opens when Scour is ready to
          process personal details.
        </Notice>
        <Link href="/schools" className={`text-sm ${link}`}>
          Find a school instead
        </Link>
      </div>
    );
  if (sentTo)
    return (
      <div className="grid gap-4" role="status">
        <span className="grid size-12 place-items-center rounded-full bg-soft text-teal-dark">
          <Icon name="inbox" className="size-6" />
        </span>
        <div>
          <p className="font-heading text-xl font-black">Check your email</p>
          <p className="mt-1 text-sm leading-6">
            We asked our email service to send a confirmation link to{' '}
            <strong className="break-all">{sentTo}</strong>. Open it on this device to finish creating your
            account.
            {task && <> You will then continue: {task}.</>}
          </p>
        </div>
        <p className="text-xs leading-5 text-muted">
          It can take a few minutes. Check spam too. The link works once and expires after a short time.
        </p>
        <Link href={`/verify-email?email=${encodeURIComponent(sentTo)}`} className={`text-sm ${link}`}>
          Didn&apos;t get it? Request a new link
        </Link>
      </div>
    );
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const emailValue = String(f.get('email') ?? '');
        // Kept on this device so the task survives email confirmation, even from a resent link.
        if (task) rememberIntent(next, task);
        const result = await run(() =>
          callApi<{ confirmationRequired?: boolean }>('auth', {
            body: { action: 'sign_up', email: emailValue, password: f.get('password'), next },
          }),
        );
        if (result === undefined) return;
        if (result.confirmationRequired) setSentTo(emailValue);
        else {
          if (next !== '/account') clearIntent();
          router.replace(next);
          router.refresh();
        }
      }}
    >
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={254} />
      <PasswordField
        autoComplete="new-password"
        hint="At least 8 characters. A passphrase is easier to remember."
      />
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Creating account…' : 'Create account'}
      </Button>
      <p className="text-xs leading-5 text-muted">
        An account never grants school or staff authority by itself. School access is added later through a
        claim that Scour checks independently.
      </p>
      <p className="border-t border-line pt-4 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href={withNext('/sign-in', next)} className={link}>
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function EmailRequestForm({
  action,
  button,
  initialEmail = '',
}: {
  action: 'recover' | 'resend_confirmation';
  button: string;
  initialEmail?: string;
}) {
  const { run, busy, failure } = useAction();
  const [message, setMessage] = useState('');
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const r = await run(() =>
          callApi<{ message?: string }>('auth', { body: { action, email: f.get('email') } }),
        );
        if (r) setMessage(r.message ?? 'Request received.');
      }}
    >
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      {message && (
        <Notice role="status" title="Request received">
          {message} Links expire after a short time. If nothing arrives, check spam, wait a minute and try
          once more.
        </Notice>
      )}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        defaultValue={initialEmail}
      />
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Sending…' : button}
      </Button>
      <p className="border-t border-line pt-4 text-center text-sm">
        <Link href="/sign-in" className={link}>
          Back to sign-in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const { run, busy, failure, setFailure } = useAction();
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (f.get('password') !== f.get('confirm')) {
          setFailure({
            code: 'mismatch',
            message: 'The two passwords are different.',
            fieldErrors: [],
            retryable: false,
          });
          return;
        }
        const done = await run(() =>
          callApi('auth', { body: { action: 'update_password', password: f.get('password') } }),
        );
        if (done) {
          router.replace('/account?updated=password');
          router.refresh();
        }
      }}
    >
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      {failure?.code === 'recovery_expired' && (
        <Link href="/forgot-password" className={`text-sm ${link}`}>
          Request a new reset link
        </Link>
      )}
      <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters." />
      <ConfirmPassword />
      <Button type="submit" variant="primary" disabled={busy} className="w-full">
        {busy ? 'Saving…' : 'Save new password'}
      </Button>
    </form>
  );
}

function ConfirmPassword() {
  const [mismatch, setMismatch] = useState(false);
  return (
    <div
      onBlur={(e) => {
        const form = (e.target as HTMLInputElement).form;
        if (!form) return;
        const f = new FormData(form);
        setMismatch(Boolean(f.get('confirm')) && f.get('confirm') !== f.get('password'));
      }}
    >
      <PasswordField
        label="Repeat new password"
        name="confirm"
        autoComplete="new-password"
        error={mismatch ? 'The two passwords are different.' : undefined}
      />
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const { run, busy, failure } = useAction();
  return (
    <div className="grid gap-2">
      {failure && <ErrorSummary message={failure.message} />}
      <Button
        disabled={busy}
        onClick={async () => {
          const done = await run(() => callApi('auth', { body: { action: 'sign_out' } }));
          if (done) {
            router.replace('/');
            router.refresh();
          }
        }}
      >
        <Icon name="logout" />
        {busy ? 'Signing out…' : 'Sign out'}
      </Button>
    </div>
  );
}
