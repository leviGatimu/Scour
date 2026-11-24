import { enforceBudget } from '@/server/api/budget';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sessionDb } from '@/server/auth/client';
import { requireSameOrigin } from '@/server/auth/actor';
import { handleError, HttpError, newRequestId, readJson } from '@/server/api/http';
import { serverEnv } from '@/server/env';
import { safeReturnPath } from '@/domain/return-path';

const email = z.email().max(254);
const password = z.string().min(8).max(128);
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('sign_in'), email, password }).strict(),
  z.object({ action: z.literal('sign_up'), email, password, next: z.string().max(300).optional() }).strict(),
  z.object({ action: z.literal('sign_out') }).strict(),
  z.object({ action: z.literal('recover'), email }).strict(),
  z.object({ action: z.literal('resend_confirmation'), email }).strict(),
  z.object({ action: z.literal('update_password'), password }).strict(),
  z.object({ action: z.literal('mfa_enroll') }).strict(),
  z
    .object({ action: z.literal('mfa_verify'), factorId: z.uuid(), code: z.string().regex(/^\d{6}$/) })
    .strict(),
]);

const NO_STORE = { 'Cache-Control': 'no-store' };

function appOrigin() {
  return serverEnv().SCOUR_APP_ORIGIN ?? 'http://127.0.0.1:3102';
}

export async function GET() {
  const requestId = newRequestId();
  try {
    await enforceBudget('auth');
    const db = await sessionDb();
    const { data } = await db.auth.getUser();
    if (!data.user) return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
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
      { headers: NO_STORE },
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
    const ok = (extra: Record<string, unknown> = {}) =>
      NextResponse.json({ status: 'ok', requestId, ...extra }, { headers: NO_STORE });

    switch (b.action) {
      case 'sign_in': {
        const { error } = await db.auth.signInWithPassword({ email: b.email, password: b.password });
        if (error?.code === 'email_not_confirmed')
          throw new HttpError(
            403,
            'email_not_confirmed',
            'Confirm your email address first. Use the link we sent, or request a new one.',
          );
        if (error)
          throw new HttpError(
            401,
            'sign_in_failed',
            'Sign-in failed. Check your email and password and try again.',
          );
        return ok();
      }
      case 'sign_up': {
        // Real-person registration opens only with an approved processing configuration.
        if (serverEnv().SCOUR_ENVIRONMENT !== 'synthetic')
          throw new HttpError(
            403,
            'registration_unavailable',
            'New accounts are not open yet. Search and compare schools without an account.',
          );
        const next = safeReturnPath(b.next, '/account');
        const { data, error } = await db.auth.signUp({
          email: b.email,
          password: b.password,
          options: { emailRedirectTo: `${appOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (error)
          throw new HttpError(
            422,
            'registration_failed',
            'Account creation could not be completed. Check your details, or sign in if you already have an account.',
          );
        // With confirmations on there is no session yet; the person must open the emailed link.
        return ok({ confirmationRequired: !data.session });
      }
      case 'sign_out': {
        const { error } = await db.auth.signOut();
        if (error)
          throw new HttpError(
            503,
            'sign_out_failed',
            'Sign-out could not be completed. Retry before leaving this device.',
            [],
            true,
          );
        return ok();
      }
      case 'recover': {
        // The same answer whether or not the address has an account, so this cannot be used to find accounts.
        await db.auth.resetPasswordForEmail(b.email, {
          redirectTo: `${appOrigin()}/auth/callback?next=/reset-password`,
        });
        return ok({ message: 'If an account uses that address, a reset link is on its way.' });
      }
      case 'resend_confirmation': {
        await db.auth.resend({
          type: 'signup',
          email: b.email,
          options: { emailRedirectTo: `${appOrigin()}/auth/callback?next=/account` },
        });
        return ok({ message: 'If that address is waiting for confirmation, a new link is on its way.' });
      }
      case 'update_password': {
        const { data: user } = await db.auth.getUser();
        if (!user.user)
          throw new HttpError(401, 'recovery_expired', 'This reset link has expired. Request a new one.');
        const { error } = await db.auth.updateUser({ password: b.password });
        if (error)
          throw new HttpError(
            422,
            'password_update_failed',
            'That password could not be saved. Choose a different password of at least 8 characters.',
          );
        return ok();
      }
      case 'mfa_enroll':
      case 'mfa_verify': {
        const { data: user, error: userError } = await db.auth.getUser();
        if (userError || !user.user)
          throw new HttpError(
            401,
            'sign_in_required',
            'Sign in before setting up two-factor authentication.',
          );
        if (b.action === 'mfa_enroll') {
          const { data, error } = await db.auth.mfa.enroll({
            factorType: 'totp',
            friendlyName: 'Scour staff',
          });
          if (error)
            throw new HttpError(
              422,
              'mfa_failed',
              'Authenticator setup could not be completed. Use your existing authenticator or try again.',
            );
          return NextResponse.json(
            { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret },
            { headers: NO_STORE },
          );
        }
        const { error } = await db.auth.mfa.challengeAndVerify({ factorId: b.factorId, code: b.code });
        if (error)
          throw new HttpError(
            422,
            'mfa_failed',
            'That code could not be verified. Enter the current code from your authenticator.',
          );
        return ok();
      }
    }
  } catch (e) {
    return handleError(e, requestId, 'auth');
  }
}
