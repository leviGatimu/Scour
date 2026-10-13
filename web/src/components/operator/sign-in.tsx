'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '../ui/button';
import { Notice } from '../ui/notice';
import { operatorRequest } from '@/lib/operator-api';
export function SignIn({ synthetic, next }: { synthetic: boolean; next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [create, setCreate] = useState(false);
  return (
    <form
      className="grid max-w-md gap-4 rounded-[18px] border border-line bg-field p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage('');
        const f = new FormData(e.currentTarget);
        try {
          await operatorRequest('auth', {
            action: create ? 'sign_up' : 'sign_in',
            email: f.get('email'),
            password: f.get('password'),
          });
          router.replace(next);
          router.refresh();
        } catch (e) {
          setMessage(e instanceof Error ? e.message : 'Sign-in failed. Retry.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-xl">{create ? 'Create a local operator account' : 'Welcome back'}</h2>
      <label className="grid gap-1 text-sm font-bold">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          className="min-h-11 px-3"
        />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        Password
        <input
          name="password"
          type="password"
          autoComplete={create ? 'new-password' : 'current-password'}
          required
          minLength={8}
          maxLength={128}
          className="min-h-11 px-3"
        />
      </label>
      {message && (
        <Notice tone="error" role="alert">
          {message}
        </Notice>
      )}
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Please wait…' : create ? 'Create account' : 'Sign in'}
      </Button>
      {synthetic && (
        <Button
          onClick={() => {
            setCreate(!create);
            setMessage('');
          }}
        >
          {create ? 'Use an existing account' : 'Create a demonstration account'}
        </Button>
      )}
      <p className="text-xs text-muted">
        Signing in grants no school authority. Claims need an independent check before edits are allowed.
      </p>
    </form>
  );
}
