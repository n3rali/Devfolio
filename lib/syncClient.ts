'use client';

import { emptyStore, loadStore } from './store';
import { hasData, mergeStores, newCode, openStore, sealStore, syncKeys } from './sync';
import { readRaw, saveStore, subscribe } from './useStore';
import type { Store } from './types';

/** What this browser remembers about its profile. dirty = local changes not yet uploaded. */
type Saved = { code: string; etag: string; dirty: boolean };
export type SyncState = { code: string | null; state: 'off' | 'saving' | 'saved' | 'error' | 'gone'; savedAt: number | null };

const KEY = 'devfolio:sync';
const PUSH_DELAY = 8000; // one upload per editing pause keeps the free storage quota
const RETRY_DELAY = 60_000;

let state: SyncState = { code: null, state: 'off', savedAt: null };
const listeners = new Set<() => void>();
let saved: Saved | null = null;
let seen: string | null = null; // store JSON already in sync, so writing it back is not taken for an edit
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();
let started = false;

export const getSync = () => state;
export const subscribeSync = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const set = (patch: Partial<SyncState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

function remember(s: Saved | null) {
  saved = s;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {}
}

function recall(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return typeof s?.code === 'string' && typeof s.etag === 'string' ? { code: s.code, etag: s.etag, dirty: !!s.dirty } : null;
  } catch {
    return null;
  }
}

const local = () => loadStore(readRaw());

function write(s: Store) {
  seen = JSON.stringify(s);
  saveStore(s);
}

/** Network steps run one at a time, so an upload never races a download. */
const serial = <T,>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

/** Offline or a server failure: says so and tries again later. */
function fail() {
  if (!saved) return;
  set({ state: 'error' });
  clearTimeout(timer);
  timer = setTimeout(() => run(pull), RETRY_DELAY);
}

const run = (step: () => Promise<void>) => serial(() => step()).catch(fail); // serial would hand step the previous result as an argument

/** Another attempt can help; a refused request would only be refused again. */
const isTemporary = (status: number) => status === 429 || status >= 500;

async function api(method: 'GET' | 'PUT' | 'DELETE', id: string, body?: object, keepalive = false) {
  const url = method === 'PUT' ? '/api/sync' : `/api/sync?id=${id}${method === 'GET' && saved?.etag ? `&etag=${encodeURIComponent(saved.etag)}` : ''}`;
  const res = await fetch(url, { method, keepalive, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body && JSON.stringify(body) });
  return { status: res.status, data: res.status === 204 ? {} : await res.json().catch(() => ({})) };
}

async function push(keepalive = false, retries = 2): Promise<void> {
  if (!saved) return;
  const { id, key } = await syncKeys(saved.code);
  const raw = readRaw();
  const snapshot = loadStore(raw);
  set({ state: 'saving' });
  const r = await api('PUT', id, { id, data: await sealStore(snapshot, key), ...(saved.etag && { etag: saved.etag }) }, keepalive);
  if (!saved) return;
  if (r.status === 409 && retries > 0) return pull(retries - 1); // another device saved first: merge, then upload again
  if (isTemporary(r.status)) return fail();
  if (r.status !== 200) return set({ state: 'error' });
  const stillSame = readRaw() === raw;
  remember({ ...saved, etag: r.data.etag, dirty: !stillSame });
  if (stillSame) seen = raw;
  set({ state: 'saved', savedAt: Date.now() });
}

async function pull(retries = 2): Promise<void> {
  if (!saved) return;
  if (!saved.etag) return push(false, retries); // never uploaded yet: a 404 here would look like a deleted profile
  const { id, key } = await syncKeys(saved.code);
  const r = await api('GET', id);
  if (!saved) return;
  if (r.status === 404) {
    remember(null); // deleted on another device: this one keeps its copy and stops syncing
    return set({ code: null, state: 'gone' });
  }
  if (isTemporary(r.status)) return fail();
  if (r.status !== 200) return set({ state: 'error' });
  if (!r.data.unchanged) {
    const remote = await openStore(r.data.data, key);
    if (!remote) return set({ state: 'error' });
    write(saved.dirty ? mergeStores(local(), remote) : remote);
    remember({ ...saved, etag: r.data.etag });
  }
  if (saved.dirty) return push(false, retries);
  set({ state: 'saved', savedAt: state.savedAt ?? Date.now() });
}

function onChange() {
  if (!saved || readRaw() === seen) return;
  if (!saved.dirty) remember({ ...saved, dirty: true });
  clearTimeout(timer);
  timer = setTimeout(() => run(push), PUSH_DELAY);
}

/** Runs once per tab from the layout: downloads changes from other devices and uploads this one's. */
export function startSync() {
  if (started) return;
  started = true;
  subscribe(onChange);
  document.addEventListener('visibilitychange', () => {
    if (!saved) return;
    if (document.visibilityState === 'hidden' && saved.dirty) {
      clearTimeout(timer);
      void run(() => push(true));
    } else if (document.visibilityState === 'visible') void run(pull);
  });
  window.addEventListener('online', () => void run(pull));
  saved = recall();
  if (!saved) return;
  seen = readRaw();
  set({ code: saved.code, state: 'saving' });
  void run(pull);
}

/** Makes a new profile from what this browser already has and returns its recovery code. */
export async function createProfile(): Promise<string> {
  const code = newCode();
  remember({ code, etag: '', dirty: true });
  seen = readRaw();
  set({ code, state: 'saving', savedAt: null });
  await run(push);
  return code;
}

/** Opens a profile by its code. keepLocal adds this browser's vacancies to it. */
export async function joinProfile(code: string, keepLocal: boolean): Promise<'ok' | 'notFound' | 'error'> {
  return serial(async () => {
    const { id, key } = await syncKeys(code);
    const r = await fetch(`/api/sync?id=${id}`).then(async (res) => ({ status: res.status, data: await res.json().catch(() => ({})) }), () => ({ status: 0, data: {} }));
    if (r.status === 404) return 'notFound';
    const remote = r.status === 200 ? await openStore(r.data.data, key) : null;
    if (!remote) return 'error';
    const mine = local();
    const merge = keepLocal && hasData(mine);
    write(merge ? mergeStores(remote, mine) : remote);
    remember({ code, etag: r.data.etag, dirty: merge });
    set({ code, state: 'saved', savedAt: Date.now() });
    if (merge) await push().catch(fail);
    return 'ok';
  });
}

/** Forgets the code here. clearData also empties this browser, for a shared computer. */
export function leaveProfile(clearData: boolean) {
  clearTimeout(timer);
  remember(null);
  if (clearData) write(emptyStore());
  set({ code: null, state: 'off', savedAt: null });
}

/** Deletes the profile from the server; this browser keeps its copy. */
export async function deleteProfile(): Promise<boolean> {
  if (!saved) return true;
  const { id } = await syncKeys(saved.code);
  const r = await serial(() => api('DELETE', id)).catch(() => ({ status: 0 }));
  if (r.status !== 204) return false;
  leaveProfile(false);
  return true;
}
