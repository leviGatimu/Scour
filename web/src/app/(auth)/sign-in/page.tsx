import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/auth/auth-forms';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Icon } from '@/components/ui/icon';
import { safeReturnPath } from '@/domain/return-path';
import { currentAccount } from '@/server/auth/account';
import { taskContext } from '@/server/auth/task-context';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const p = await searchParams;
  const next = safeReturnPath(p.next, '/account');
  const { user } = await currentAccount();
  if (user) redirect(next);
  const task = await taskContext(next);
  return (
    <AuthLayout
      title="Welcome back"
      intro="Sign in to Scour. Families, teachers and school staff use the same account. Searching schools never needs one."
      context={
        task && (
          <>
            <Icon name="arrow" className="mt-0.5 size-4" />
            <span>
              <strong>After signing in:</strong> {task}
            </span>
          </>
        )
      }
    >
      <SignInForm
        next={next}
        notice={
          p.reason === 'expired'
            ? 'Your session ended. Sign in again to continue where you left off.'
            : undefined
        }
      />
    </AuthLayout>
  );
}
