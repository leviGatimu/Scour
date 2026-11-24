// Resolves where to send someone after sign-in. Only internal, known destinations are allowed, so a crafted
// link can never redirect off-site or into an API route.
const ALLOWED = [
  /^\/account$/,
  /^\/workspace$/,
  /^\/review(\/(evidence|corrections))?$/,
  /^\/imports$/,
  /^\/security$/,
  /^\/referrals(\/[0-9a-f-]{36}(\/confirm)?)?$/,
  /^\/schools\/[a-z0-9-]{1,120}(\/introduce)?$/,
  /^\/jobs(\/[0-9a-f-]{36}(\/apply)?)?$/,
  /^\/teacher(\/(profile|applications(\/[0-9a-f-]{36})?))?$/,
  /^\/school\/[0-9a-f-]{36}(\/[a-z0-9/-]{1,120})?$/,
  /^\/admin(\/[a-z0-9/-]{1,120})?$/,
  /^\/reset-password$/,
];

/** Returns a safe internal path (path plus a small allowlisted query), or the fallback. */
export function safeReturnPath(raw: unknown, fallback = '/account'): string {
  if (typeof raw !== 'string' || raw.length > 300) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  let url: URL;
  try {
    url = new URL(raw, 'http://scour.invalid');
  } catch {
    return fallback;
  }
  if (url.origin !== 'http://scour.invalid') return fallback;
  if (!ALLOWED.some((r) => r.test(url.pathname))) return fallback;
  // Only non-personal selection hints may travel in the query string.
  const query = new URLSearchParams();
  for (const key of ['offering', 'tab']) {
    const v = url.searchParams.get(key);
    if (v && /^[0-9a-z-]{1,64}$/.test(v)) query.set(key, v);
  }
  const q = query.toString();
  return url.pathname + (q ? `?${q}` : '');
}
