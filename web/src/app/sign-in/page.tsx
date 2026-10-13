import { PageHeading } from '@/components/ui/page-heading';
import { SignIn } from '@/components/operator/sign-in';
import { serverEnv } from '@/server/env';
export const dynamic = 'force-dynamic';
export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const p = await searchParams;
  const next = p.next === '/review' ? '/review' : '/workspace';
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="School workspace sign-in"
        description="Keep school facts current through scoped access and independent review."
        guide={false}
      />
      <div className="py-8">
        <SignIn synthetic={serverEnv().SCOUR_ENVIRONMENT === 'synthetic'} next={next} />
      </div>
    </main>
  );
}
