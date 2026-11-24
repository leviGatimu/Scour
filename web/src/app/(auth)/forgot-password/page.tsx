import type { Metadata } from 'next';
import { EmailRequestForm } from '@/components/auth/auth-forms';
import { AuthLayout } from '@/components/auth/auth-layout';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false } };

export default function ForgotPassword() {
  return (
    <AuthLayout
      title="Forgotten your password?"
      intro="Enter your account email and we will send a link to choose a new password. For your security, the reply is the same whether or not the address has an account."
    >
      <EmailRequestForm action="recover" button="Send reset link" />
    </AuthLayout>
  );
}
