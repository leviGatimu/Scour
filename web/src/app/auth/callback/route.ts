import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { sessionDb } from '@/server/auth/client';
import { safeReturnPath } from '@/domain/return-path';
import { serverEnv } from '@/server/env';

const OTP_TYPES = new Set(['signup', 'recovery', 'email', 'email_change', 'invite', 'magiclink']);

/**
 * Completes an emailed Supabase link (PKCE code or token hash) and continues to a safe internal page.
 * Failures go to a page that explains what to do next; nothing about the account is revealed.
 */
export async function GET(request: NextRequest) {
  const origin = serverEnv().SCOUR_APP_ORIGIN ?? request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  const next = safeReturnPath(params.get('next'), '/account');
  const fail = (reason: string) => NextResponse.redirect(new URL(`/auth/error?reason=${reason}`, origin));
  if (params.get('error')) return fail(params.get('error_code') === 'otp_expired' ? 'expired' : 'invalid');
  const db = await sessionDb();
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return fail(/expired/i.test(error.message) ? 'expired' : 'invalid');
  } else if (tokenHash && type && OTP_TYPES.has(type)) {
    const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
    if (error) return fail(/expired/i.test(error.message) ? 'expired' : 'invalid');
  } else {
    return fail('invalid');
  }
  const response = NextResponse.redirect(new URL(next, origin));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
