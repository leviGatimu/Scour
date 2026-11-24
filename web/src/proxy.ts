import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
    {
      cookieOptions: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.SCOUR_ENVIRONMENT === 'production',
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (values) => {
          for (const { name, value } of values) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of values) response.cookies.set(name, value, options);
        },
      },
      global: {
        fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }),
      },
    },
  );
  await client.auth.getClaims();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
// Every page or API that reads a session refreshes it here, so expired access tokens renew before use.
export const config = {
  matcher: [
    '/workspace/:path*',
    '/review/:path*',
    '/imports/:path*',
    '/security',
    '/sign-in',
    '/sign-up',
    '/reset-password',
    '/account/:path*',
    '/referrals/:path*',
    '/schools/:slug/introduce',
    '/jobs/:id/apply',
    '/teacher/:path*',
    '/school/:path*',
    '/admin/:path*',
    '/api/v1/:path*',
  ],
};
