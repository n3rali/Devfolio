import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { emptyStore } from '@/lib/store';
import type { Store } from '@/lib/types';

// A browser tab reduced to what the sync client touches; modules are reloaded because they keep state.
const tab = async () => {
  vi.resetModules();
  const client = await import('@/lib/syncClient');
  const { saveStore } = await import('@/lib/useStore');
  client.startSync();
  return { ...client, saveStore };
};
const named = (fullName: string): Store => ({ ...emptyStore(), form: { ...emptyStore().form, fullName } });
const ok = (etag: string) => Response.json({ etag });
const server = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const methods = () => server.mock.calls.map(([, init]) => init?.method);
let online: () => void;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => items.set(k, v), removeItem: (k: string) => items.delete(k) });
  vi.stubGlobal('window', { addEventListener: (type: string, cb: () => void) => { if (type === 'online') online = cb; }, removeEventListener: () => {} });
  vi.stubGlobal('document', { addEventListener: () => {}, visibilityState: 'visible' });
  vi.stubGlobal('fetch', server.mockReset());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const offline = () => server.mockRejectedValueOnce(new TypeError('offline'));

it('shows an error when an upload fails offline, then retries by itself', async () => {
  const { createProfile, getSync, saveStore } = await tab();
  server.mockResolvedValueOnce(ok('1'));
  await createProfile();
  expect(getSync().state).toBe('saved');

  offline();
  saveStore(named('A'));
  await vi.advanceTimersByTimeAsync(8000);
  await vi.waitFor(() => expect(getSync().state).toBe('error'));

  server.mockResolvedValueOnce(Response.json({ etag: '1', unchanged: true })).mockResolvedValueOnce(ok('2'));
  await vi.advanceTimersByTimeAsync(60_000);
  await vi.waitFor(() => expect(getSync().state).toBe('saved'));
  expect(methods()).toEqual(['PUT', 'PUT', 'GET', 'PUT']);
});

it('retries after a server failure but not after a refusal', async () => {
  const { createProfile, getSync } = await tab();
  server.mockResolvedValueOnce(Response.json({}, { status: 502 })).mockResolvedValueOnce(Response.json({}, { status: 400 }));
  await createProfile();
  expect(getSync().state).toBe('error');
  await vi.advanceTimersByTimeAsync(60_000);
  await vi.waitFor(() => expect(server).toHaveBeenCalledTimes(2));
  await vi.advanceTimersByTimeAsync(300_000);
  expect(server).toHaveBeenCalledTimes(2);
});

it('keeps the code of a profile created offline and uploads it once the network is back', async () => {
  const { createProfile, getSync } = await tab();
  offline();
  const code = await createProfile();
  expect(getSync()).toMatchObject({ code, state: 'error' });

  server.mockResolvedValueOnce(ok('1'));
  online();
  await vi.waitFor(() => expect(getSync()).toMatchObject({ code, state: 'saved' }));
  expect(methods()).toEqual(['PUT', 'PUT']);
});

it('stops retrying after the visitor leaves the profile', async () => {
  const { createProfile, leaveProfile, getSync } = await tab();
  offline();
  await createProfile();
  leaveProfile(false);
  await vi.advanceTimersByTimeAsync(300_000);
  expect(server).toHaveBeenCalledTimes(1);
  expect(getSync().state).toBe('off');
});

it('merges with another device after joining a profile', async () => {
  const { createProfile, joinProfile, leaveProfile, getSync, saveStore } = await tab();
  server.mockResolvedValueOnce(ok('1'));
  const code = await createProfile();
  const { data } = JSON.parse(String(server.mock.calls[0][1]!.body));
  leaveProfile(false);

  server.mockResolvedValueOnce(Response.json({ etag: '1', data }));
  expect(await joinProfile(code, false)).toBe('ok');
  saveStore(named('B'));
  server.mockResolvedValueOnce(Response.json({ etag: '2', data })) // pull on reconnect: another device saved meanwhile
    .mockResolvedValueOnce(Response.json({}, { status: 409 })) // and saves once more before the upload
    .mockResolvedValueOnce(Response.json({ etag: '3', data }))
    .mockResolvedValueOnce(ok('4'));
  online();
  await vi.waitFor(() => expect(server).toHaveBeenCalledTimes(6));
  await vi.waitFor(() => expect(getSync().state).toBe('saved'));
});
