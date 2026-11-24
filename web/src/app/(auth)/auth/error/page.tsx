import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Icon } from '@/components/ui/icon';

export const metadata: Metadata = { title: 'Link problem', robots: { index: false } };

const CHOICES = [
  ['/verify-email', 'Confirm my email address', 'Get a new confirmation link'],
  ['/forgot-password', 'Reset my password', 'Get a new reset link'],
  ['/sign-in', 'Sign in', 'If your account is already confirmed'],
] as const;

/** System state for a failed emailed link. Says nothing about whether an account exists. */
export default async function AuthError({ searchParams }: PageProps<'/auth/error'>) {
  const p = await searchParams;
  const expired = p.reason === 'expired';
  return (
    <AuthLayout
      title={expired ? 'That link has expired' : 'That link did not work'}
      intro={
        expired
          ? 'Email links work once and only for a short time. Choose what you were trying to do and we will send a fresh one.'
          : 'It may have been used already, copied incompletely or opened in a different browser. Choose what you were trying to do.'
      }
    >
      <ul className="grid gap-2">
        {CHOICES.map(([href, title, detail]) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-14 items-center justify-between gap-3 rounded-[14px] border border-line bg-surface px-4 py-2 hover:border-teal hover:bg-soft"
            >
              <span>
                <span className="block text-sm font-extrabold">{title}</span>
                <span className="block text-xs text-muted">{detail}</span>
              </span>
              <Icon name="next" />
            </Link>
          </li>
        ))}
      </ul>
    </AuthLayout>
  );
}
