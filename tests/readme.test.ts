import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanReadme, fetchReadmes } from '@/lib/readme';

afterEach(() => vi.unstubAllGlobals());

describe('cleanReadme', () => {
  it('drops badges, images, html and code, keeps prose and link text', () => {
    const md = '# App\n[![ci](https://b/x.svg)](https://ci)\n<p align="center">Hi</p>\n![shot](a.png)\n```sh\nnpm i\n```\nBus map for [Almaty](https://almaty.kz).';
    expect(cleanReadme(md)).toBe('# App Hi Bus map for Almaty.');
  });
  it('caps the length', () => expect(cleanReadme('a'.repeat(9000)).length).toBe(1500));
});

describe('fetchReadmes', () => {
  it('never requests a url built from an unsafe login or repo name', async () => {
    const f = vi.fn(async () => new Response('Text'));
    vi.stubGlobal('fetch', f);
    expect(await fetchReadmes('oc/../x', ['ok'])).toEqual({});
    expect(await fetchReadmes('octocat', ['../../etc', 'a/b', '..', 'good.repo'])).toEqual({ 'good.repo': 'Text' });
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('skips repos whose README is missing or fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async (u: string) => { if (u.includes('/bad/')) throw new Error('net'); return new Response('', { status: 404 }); }));
    expect(await fetchReadmes('octocat', ['bad', 'none'])).toEqual({});
  });
});
