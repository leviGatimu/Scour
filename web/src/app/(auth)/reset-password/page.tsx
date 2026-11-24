import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/auth-forms';
import { AuthLayout } from '@/components/auth/auth-layout';
import { ButtonLink } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { currentAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ResetPassword() {
  const { user } = await currentAccount();
  if (!user)
    return (
      <AuthLayout
        title="This reset link is no longer valid"
        intro="Reset links work once and expire after a short time. Request a new one to continue."
      >
        <Notice tone="warn" role="alert">
          This reset link is no longer valid, so no password was changed.
        </Notice>
        <ButtonLink href="/forgot-password" variant="primary" className="w-full">
          Request a new reset link
        </ButtonLink>
      </AuthLayout>
    );
  return (
    <AuthLayout
      title="Choose a new password"
      intro="This link signed you in for this one step. Pick a password you don't use anywhere else."
    >
      <ResetPasswordForm />
    </AuthLayout>
  );
}
