'use client';
// What the person was trying to do when they were asked to sign in or create an account, remembered on this
// device so the task survives email confirmation (including resent links, which return to /account).
// Navigation only: it never grants access, and every destination re-checks the session and permissions.
import { safeReturnPath } from '@/domain/return-path';

const INTENT_KEY = 'scour.intent';
const PURPOSE_KEY = 'scour.purpose';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface Intent {
  path: string;
  label: string;
}

export type Purpose = 'family' | 'teacher' | 'school';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode); the journey still works through the ?next= parameter.
  }
}

/** Remember a task to resume. Paths outside the sign-in allowlist are ignored. */
export function rememberIntent(path: string, label: string) {
  const safe = safeReturnPath(path, '');
  if (!safe || safe === '/account') return;
  write(INTENT_KEY, JSON.stringify({ path: safe, label: label.slice(0, 140), at: Date.now() }));
}

export function readIntent(): Intent | null {
  const raw = read(INTENT_KEY);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { path?: unknown; label?: unknown; at?: unknown };
    const path = safeReturnPath(v.path, '');
    if (!path || typeof v.label !== 'string' || typeof v.at !== 'number' || Date.now() - v.at > MAX_AGE_MS) {
      write(INTENT_KEY, null);
      return null;
    }
    return { path, label: v.label };
  } catch {
    write(INTENT_KEY, null);
    return null;
  }
}

export function clearIntent() {
  write(INTENT_KEY, null);
}

export function readPurpose(): Purpose | null {
  const v = read(PURPOSE_KEY);
  return v === 'family' || v === 'teacher' || v === 'school' ? v : null;
}

export function savePurpose(p: Purpose | null) {
  write(PURPOSE_KEY, p);
}
