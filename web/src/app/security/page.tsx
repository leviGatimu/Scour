import { redirect } from 'next/navigation';
import { sessionDb } from '@/server/auth/client';
import { Security } from '@/components/operator/security';
import { PageHeading } from '@/components/ui/page-heading';
export const dynamic = 'force-dynamic';
export default async function SecurityPage() {
  const db = await sessionDb();
  const { data: user } = await db.auth.getUser();
  if (!user.user) redirect('/sign-in');
  const { data: factors } = await db.auth.mfa.listFactors();
  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Two-factor authentication"
        description="Protect review decisions with an authenticator."
        guide={false}
      />
      <Security initial={{ aal: aal?.currentLevel ?? 'aal1', factors: factors?.totp ?? [] }} />
    </main>
  );
}
