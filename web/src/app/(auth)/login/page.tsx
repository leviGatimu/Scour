import { redirect } from 'next/navigation';
import { safeReturnPath } from '@/domain/return-path';

/** Common alias for /sign-in. */
export default async function Login({ searchParams }: PageProps<'/login'>) {
  const p = await searchParams;
  const next = safeReturnPath(p.next, '');
  redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : '/sign-in');
}
