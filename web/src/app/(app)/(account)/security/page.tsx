import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Security } from '@/components/operator/security';
import { Panel } from '@/components/ui/data';
import { safeReturnPath } from '@/domain/return-path';
import { sessionDb } from '@/server/auth/client';

export const metadata: Metadata = { title: 'Sign-in and security', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function SecurityPage({ searchParams }: PageProps<'/security'>) {
  const next = safeReturnPath((await searchParams).next, '/account');
  const db = await sessionDb();
  const { data: user } = await db.auth.getUser();
  // The sign-in allowlist carries /security without its own ?next, so a signed-out visitor returns here.
  if (!user.user) redirect(`/sign-in?next=${encodeURIComponent('/security')}`);
  const { data: factors } = await db.auth.mfa.listFactors();
  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div>
        <h1 className="text-[clamp(26px,3vw,34px)]">Two-factor authentication</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
          Scour staff need a current authenticator code in each session, as well as their password. Verifying
          protects your account; it does not grant any role.
        </p>
      </div>
      <Panel>
        <Security next={next} initial={{ aal: aal?.currentLevel ?? 'aal1', factors: factors?.totp ?? [] }} />
      </Panel>
    </div>
  );
}
