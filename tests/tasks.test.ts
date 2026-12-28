import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearNotice, getTask, runTask } from '@/lib/tasks';

const at = (pathname: string) => vi.stubGlobal('window', { location: { pathname } });
const deferred = <T,>() => { let done!: (v: T) => void; const promise = new Promise<T>((r) => { done = r; }); return { promise, done }; };
let key = '';
let n = 0;
beforeEach(() => { key = `t${n++}`; at('/kk/build'); });

describe('background tasks', () => {
  it('opens the result when the visitor stayed, even in the other language', async () => {
    const d = deferred<{ open: string }>();
    const run = runTask(key, () => d.promise);
    expect(getTask(key).pending).toBe(true);
    at('/ru/build');
    d.done({ open: '/result' });
    await run;
    expect(getTask(key)).toMatchObject({ pending: false, notice: { href: '/result', ok: true, go: true } });
  });

  it('only notifies when the visitor went to another page', async () => {
    const d = deferred<{ open: string }>();
    const run = runTask(key, () => d.promise);
    at('/kk/jobs');
    d.done({ open: '/result' });
    await run;
    expect(getTask(key).notice).toEqual({ href: '/result', ok: true, go: false });
    clearNotice(key);
    expect(getTask(key).notice).toBeUndefined();
  });

  it('says nothing when the result page is already open', async () => {
    at('/kk/result');
    await runTask(key, async () => ({ open: '/result' }));
    expect(getTask(key).notice).toBeUndefined();
  });

  it('keeps an error for the page and points back to it from elsewhere', async () => {
    const d = deferred<{ error: 'ai_failed' }>();
    const run = runTask(key, () => d.promise);
    at('/kk/jobs');
    d.done({ error: 'ai_failed' });
    await run;
    expect(getTask(key)).toMatchObject({ error: 'ai_failed', notice: { href: '/build', ok: false } });
  });

  it('does not start the same task twice and recovers from a crash', async () => {
    const d = deferred<undefined>();
    const fn = vi.fn(() => d.promise);
    const run = runTask(key, fn);
    await runTask(key, fn);
    expect(fn).toHaveBeenCalledTimes(1);
    d.done(undefined);
    await run;
    await runTask(key, async () => { throw new Error('x'); });
    expect(getTask(key)).toMatchObject({ pending: false, error: 'network' });
  });
});
