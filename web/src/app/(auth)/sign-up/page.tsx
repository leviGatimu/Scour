import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignUpForm } from '@/components/auth/auth-forms';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Icon } from '@/components/ui/icon';
import { safeReturnPath } from '@/domain/return-path';
import { currentAccount } from '@/server/auth/account';
import { taskContext } from '@/server/auth/task-context';
import { serverEnv } from '@/server/env';

export const metadata: Metadata = { title: 'Create an account', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function SignUpPage({ searchParams }: PageProps<'/sign-up'>) {
  const p = await searchParams;
  const next = safeReturnPath(p.next, '/account');
  if ((await currentAccount()).user) redirect(next);
  const task = await taskContext(next);
  return (
    <AuthLayout
      title="Create your account"
      intro={
        task
          ? 'One quick step, then you carry on with what you started.'
          : 'Contact schools through Scour, follow your introductions, or apply for teaching jobs.'
      }
      context={
        task && (
          <>
            <Icon name="arrow" className="mt-0.5 size-4" />
            <span>
              <strong>Next:</strong> {task}
            </span>
          </>
        )
      }
    >
      <SignUpForm next={next} task={task} open={serverEnv().SCOUR_ENVIRONMENT === 'synthetic'} />
    </AuthLayout>
  );
}
