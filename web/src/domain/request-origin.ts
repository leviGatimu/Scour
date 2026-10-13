/** Expected origin comes from deployment configuration, never forwarded headers or a proxy's internal URL. */
export function isAllowedRequestOrigin(
  origin: string | null,
  expected: string,
  fetchSite: string | null,
): boolean {
  if (!origin || fetchSite === 'cross-site') return false;
  try {
    const u = new URL(origin);
    return origin === u.origin && u.origin === new URL(expected).origin;
  } catch {
    return false;
  }
}
