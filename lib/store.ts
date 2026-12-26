import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { Store } from './types';

export const STORAGE_KEY = 'devfolio:v1';

export const emptyStore = (): Store => ({
  version: 1,
  profile: null,
  form: { fullName: '', title: '', location: '', email: '', phone: '', link: '', skills: [], education: [], experience: [], selectedRepos: [] },
  results: {},
  template: 'minimal',
});

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Never throws: anything unreadable or from another version becomes an empty store. */
export function loadStore(raw: string | null): Store {
  try {
    const s: unknown = JSON.parse(raw ?? '');
    if (isObj(s) && s.version === 1 && isObj(s.form) && isObj(s.results)) {
      const base = emptyStore();
      return { ...base, ...s, form: { ...base.form, ...s.form } } as Store;
    }
  } catch {}
  return emptyStore();
}

// In-memory copy of the saved JSON; undefined = not read yet. Keeps working if localStorage is unavailable.
let cache: string | null | undefined;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  if (cache === undefined) {
    try {
      cache = localStorage.getItem(STORAGE_KEY);
    } catch {
      cache = null;
    }
  }
  return cache;
}

function subscribe(cb: () => void) {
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
