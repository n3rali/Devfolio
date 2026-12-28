'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { STORAGE_KEY, emptyStore, loadStore } from './store';
import type { Store } from './types';

// In-memory copy of the saved JSON; undefined = not read yet. Keeps working if localStorage is unavailable.
let cache: string | null | undefined;
const listeners = new Set<() => void>();

export function readRaw(): string | null {
  if (cache === undefined) {
    try {
      cache = localStorage.getItem(STORAGE_KEY);
    } catch {
      cache = null;
    }
  }
  return cache;
}

export function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = undefined;
      cb();
    }
  };
  listeners.add(cb);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function saveStore(s: Store): void {
  cache = JSON.stringify(s);
  try {
    localStorage.setItem(STORAGE_KEY, cache);
  } catch {} // shortcut: quota/private-mode failures keep data only for this tab
  listeners.forEach((l) => l());
}

const SERVER = Symbol('server');

/** [store, update, hydrated]; hydrated is false during SSR and the first client render. */
export function useStore(): [Store, (update: (s: Store) => Store) => void, boolean] {
  const raw = useSyncExternalStore<string | null | typeof SERVER>(subscribe, readRaw, () => SERVER);
  const store = useMemo(() => (raw === SERVER ? emptyStore() : loadStore(raw)), [raw]);
  const update = useCallback((fn: (s: Store) => Store) => saveStore(fn(loadStore(readRaw()))), []);
  return [store, update, raw !== SERVER];
}
