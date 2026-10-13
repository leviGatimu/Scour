'use client';
// Hands a request from home/guided entry to /search inside the same tab without putting private text in URLs.
import { canonicalNeedsSchema, type CanonicalNeeds } from '@/domain/needs';

export const HANDOFF_KEY = 'scour.search.handoff';

export type Handoff = { kind: 'text'; text: string } | { kind: 'needs'; needs: CanonicalNeeds };

export function setHandoff(h: Handoff): void {
  try {
    window.sessionStorage.setItem(
      HANDOFF_KEY,
      JSON.stringify({ ...h, expiresAt: Date.now() + 30 * 60 * 1000 }),
    );
  } catch {
    // Storage unavailable: /search simply opens empty and the visitor can retype.
  }
}

/** Reads and removes the handoff so it is used once. */
export function takeHandoff(): Handoff | null {
  try {
    const raw = window.sessionStorage.getItem(HANDOFF_KEY);
    window.sessionStorage.removeItem(HANDOFF_KEY);
    if (!raw) return null;
    if (raw.length > 16000) return null;
    const value = JSON.parse(raw) as Partial<Handoff> & { expiresAt?: number };
    if (typeof value.expiresAt !== 'number' || value.expiresAt <= Date.now()) return null;
    if (value.kind === 'text' && typeof value.text === 'string')
      return { kind: 'text', text: value.text.slice(0, 1200) };
    if (value.kind === 'needs') {
      const parsed = canonicalNeedsSchema.safeParse(value.needs);
      if (parsed.success) return { kind: 'needs', needs: parsed.data };
    }
  } catch {
    // Ignore malformed or blocked storage.
  }
  return null;
}
