'use client';
// Temporary guest selections (shortlist and comparison), stored per browser tab in sessionStorage.
// Holds only public offering identifiers and names: never needs, request text or personal details.
// Survives reloads and navigation in the same tab; cleared when the tab closes or from Settings.
import { useSyncExternalStore } from 'react';

export interface SelectedOption {
  offeringId: string;
  slug: string;
  name: string;
}

export const SHORTLIST_KEY = 'scour.shortlist.v1';
export const COMPARE_KEY = 'scour.compare.v1';
export const SHORTLIST_MAX = 20;
export const COMPARE_MAX = 3;

const EMPTY: SelectedOption[] = [];
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: SelectedOption[] }>();

function isOption(x: unknown): x is SelectedOption {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.offeringId === 'string' &&
    /^[0-9a-f-]{36}$/i.test(o.offeringId) &&
    typeof o.slug === 'string' &&
    o.slug.length <= 120 &&
    typeof o.name === 'string' &&
    o.name.length <= 200
  );
}

function read(key: string, max: number): SelectedOption[] {
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(key);
  } catch {
    return cache.get(key)?.value ?? EMPTY; // Storage blocked: keep selections for this view.
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value;
  let value: SelectedOption[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    value = Array.isArray(parsed) ? parsed.filter(isOption).slice(0, max) : EMPTY;
  } catch {
    value = EMPTY;
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: SelectedOption[]) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked; the in-page state still updates for this view.
    cache.set(key, { raw: null, value });
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SHORTLIST_KEY || e.key === COMPARE_KEY || e.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function useList(key: string, max: number) {
  return useSyncExternalStore(
    subscribe,
    () => read(key, max),
    () => EMPTY,
  );
}

export type AddResult = 'added' | 'already' | 'full';

function add(key: string, max: number, option: SelectedOption): AddResult {
  const list = read(key, max);
  if (list.some((o) => o.offeringId === option.offeringId)) return 'already';
  // A full list is never silently trimmed: the existing selections are kept (blueprint compare contract).
  if (list.length >= max) return 'full';
  write(key, [...list, option]);
  return 'added';
}

function remove(key: string, max: number, offeringId: string) {
  write(
    key,
    read(key, max).filter((o) => o.offeringId !== offeringId),
  );
}

export const shortlist = {
  use: () => useList(SHORTLIST_KEY, SHORTLIST_MAX),
  add: (o: SelectedOption) => add(SHORTLIST_KEY, SHORTLIST_MAX, o),
  remove: (id: string) => remove(SHORTLIST_KEY, SHORTLIST_MAX, id),
};

export const comparison = {
  use: () => useList(COMPARE_KEY, COMPARE_MAX),
  add: (o: SelectedOption) => add(COMPARE_KEY, COMPARE_MAX, o),
  remove: (id: string) => remove(COMPARE_KEY, COMPARE_MAX, id),
};

/** Settings → "Clear this tab's Scour data". */
export function clearGuestData() {
  try {
    for (const key of [SHORTLIST_KEY, COMPARE_KEY]) window.sessionStorage.removeItem(key);
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith('scour.')) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Nothing stored.
  }
  cache.clear();
  listeners.forEach((l) => l());
}
