import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sessionDb } from '@/server/auth/client';
import { requireSameOrigin } from '@/server/auth/actor';
import { handleError, HttpError, newRequestId, readJson } from '@/server/api/http';
import { serverEnv } from '@/server/env';
const credentials = { email: z.email().max(254), password: z.string().min(8).max(128) };
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('sign_in'), ...credentials }).strict(),
  z.object({ action: z.literal('sign_up'), ...credentials }).strict(),
  z.object({ action: z.literal('sign_out') }).strict(),
  z.object({ action: z.literal('mfa_enroll') }).strict(),
  z
    .object({ action: z.literal('mfa_verify'), factorId: z.uuid(), code: z.string().regex(/^\d{6}$/) })
    .strict(),
]);
export async function GET() {
  const requestId = newRequestId();
  try {
    await enforceBudget('auth');
    const db = await sessionDb();
    const { data } = await db.auth.getUser();
    if (!data.user)
      return NextResponse.json({ signedIn: false }, { headers: { 'Cache-Control': 'no-store' } });
    const { data: factors, error } = await db.auth.mfa.listFactors();
    if (error)
      throw new HttpError(503, 'auth_unavailable', 'Account services are temporarily unavailable.', [], true);
    const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    return NextResponse.json(
      {
        signedIn: true,
        userId: data.user.id,
        email: data.user.email,
        aal: aal?.currentLevel ?? 'aal1',
        factors: factors.totp.map((f) => ({ id: f.id, status: f.status, friendlyName: f.friendly_name })),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'auth');
  }
}
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    await enforceBudget('auth');
    const b = await readJson(request, schema);
    const db = await sessionDb();
    if (b.action === 'sign_in') {
      const { error } = await db.auth.signInWithPassword({ email: b.email, password: b.password });
      if (error)
        throw new HttpError(
          401,
          'sign_in_failed',
          'Sign-in failed. Check your email and password and try again.',
        );
    }
    if (b.action === 'sign_up') {
      if (serverEnv().SCOUR_ENVIRONMENT !== 'synthetic')
        throw new HttpError(
          403,
          'registration_unavailable',
          'New operator registration requires an approved onboarding configuration.',
        );
      const { error } = await db.auth.signUp({ email: b.email, password: b.password });
      if (error)
        throw new HttpError(
          422,
          'registration_failed',
          'Account creation could not be completed. Check your details or sign in to an existing account.',
        );
    }
    if (b.action === 'sign_out') {
      const { error } = await db.auth.signOut();
      if (error)
        throw new HttpError(
          503,
          'sign_out_failed',
          'Sign-out could not be completed. Retry before leaving this device.',
          [],
          true,
        );
    }
    if (b.action === 'mfa_enroll' || b.action === 'mfa_verify') {
      const { data: user, error: userError } = await db.auth.getUser();
      if (userError || !user.user)
        throw new HttpError(401, 'sign_in_required', 'Sign in before setting up two-factor authentication.');
      if (b.action === 'mfa_enroll') {
        const { data, error } = await db.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: 'Scour reviewer',
        });
        if (error)
          throw new HttpError(
            422,
            'mfa_failed',
            'Authenticator setup could not be completed. Use your existing authenticator or try again.',
          );
        return NextResponse.json(
          { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret },
          { headers: { 'Cache-Control': 'no-store' } },
        );
      }
      const { error } = await db.auth.mfa.challengeAndVerify({ factorId: b.factorId, code: b.code });
      if (error)
        throw new HttpError(
          422,
          'mfa_failed',
          'That code could not be verified. Enter the current code from your authenticator.',
        );
    }
    return NextResponse.json({ status: 'ok', requestId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return handleError(e, requestId, 'auth');
  }
}
