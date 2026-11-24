import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { enforceBudget } from '@/server/api/budget';
import { handleError, newRequestId } from '@/server/api/http';
import { currentAccount } from '@/server/auth/account';
import { isStaff } from '@/domain/account';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

/**
 * Navigation hints for the header. Guests without a session cookie get an immediate answer with no Auth call.
 * The response names destinations only; every page and action re-checks authority itself.
 */
export async function GET() {
  const requestId = newRequestId();
  try {
    const store = await cookies();
    if (!store.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token')))
      return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
    const { user, account } = await currentAccount();
    if (!user || !account) return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
    await enforceBudget('operator', user.id);
    return NextResponse.json(
      {
        signedIn: true,
        email: user.email ?? null,
        schools: account.memberships.map((m) => ({ id: m.institutionId, name: m.institutionName })),
        staff: isStaff(account),
      },
      { headers: NO_STORE },
    );
  } catch (e) {
    return handleError(e, requestId, 'session');
  }
}
