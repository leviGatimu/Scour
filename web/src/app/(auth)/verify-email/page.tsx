import type { Metadata } from 'next';
import { EmailRequestForm } from '@/components/auth/auth-forms';
import { AuthLayout } from '@/components/auth/auth-layout';

export const metadata: Metadata = { title: 'Confirm your email', robots: { index: false } };

export default async function VerifyEmail({ searchParams }: PageProps<'/verify-email'>) {
  const p = await searchParams;
  const email = typeof p.email === 'string' && p.email.length <= 254 ? p.email : '';
  return (
    <AuthLayout
      title="Confirm your email address"
      intro={
        <>
          Open the confirmation link we sent when you created your account. Links work once and expire after a
          short time. If yours has expired, request a new one below; anything you started on this device will
          be waiting on your account page.
        </>
      }
    >
      <EmailRequestForm
        action="resend_confirmation"
        button="Send a new confirmation link"
        initialEmail={email}
      />
    </AuthLayout>
  );
}
