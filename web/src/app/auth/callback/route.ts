import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { sessionDb } from '@/server/auth/client';
import { serverEnv } from '@/server/env';

const OTP_TYPES = new Set(['signup', 'recovery', 'email', 'email_change', 'invite', 'magiclink']);

/**
 * Completes an emailed Supabase link (PKCE code or token hash) and returns the user to Swagger.
 * Failures go to a page that explains what to do next; nothing about the account is revealed.
 */
export async function GET(request: NextRequest) {
  const origin = serverEnv().SCOUR_APP_ORIGIN ?? request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  const redirect = (status: string) => {
    const url = new URL('/api-docs', origin);
    url.searchParams.set('auth', status);
    const response = NextResponse.redirect(url);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  };
  if (params.get('error'))
    return redirect(params.get('error_code') === 'otp_expired' ? 'expired' : 'invalid');
  const db = await sessionDb();
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return redirect(/expired/i.test(error.message) ? 'expired' : 'invalid');
  } else if (tokenHash && type && OTP_TYPES.has(type)) {
    const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
    if (error) return redirect(/expired/i.test(error.message) ? 'expired' : 'invalid');
  } else {
    return redirect('invalid');
  }
  return redirect(type === 'recovery' || params.get('next') === '/reset-password' ? 'recovery' : 'confirmed');
}
