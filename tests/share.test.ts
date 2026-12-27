import { describe, expect, it } from 'vitest';
import { decodeShare, encodeShare } from '@/lib/share';
import { emptyStore } from '@/lib/store';
import type { AiResult, Store } from '@/lib/types';

const ai: AiResult = { summary: 'Сәлем, мен Айгерім', skills: ['React'], projects: [{ name: 'bus', description: 'Карта' }] };
const repo = (name: string, url = `https://github.com/a/${name}`) => ({ name, description: 'd', language: 'TS', stars: 3, url });
const store: Store = {
  ...emptyStore(),
  profile: { login: 'a', name: 'A', avatarUrl: 'https://avatars.githubusercontent.com/u/1', bio: '', location: '', blog: '', repos: [repo('bus'), repo('private-idea')] },
  form: { ...emptyStore().form, fullName: 'Айгерім', email: 'a@b.kz', phone: '+7 700', selectedRepos: ['bus', 'private-idea'] },
  results: { kk: ai },
  template: 'cards',
};

describe('share link', () => {
  it('round-trips the portfolio', async () => {
    const d = await decodeShare(await encodeShare(store, ai, 'kk'));
    expect(d).toMatchObject({ lang: 'kk', ai, store: { template: 'cards', form: { fullName: 'Айгерім', email: 'a@b.kz' } } });
  });
  it('leaves out the phone, jobs and repos that are not shown', async () => {
    const d = (await decodeShare(await encodeShare(store, ai, 'kk')))!;
    expect(d.store.form.phone).toBe('');
    expect(d.store.jobs).toEqual([]);
    expect(d.store.profile!.repos.map((r) => r.name)).toEqual(['bus']);
  });
  it('drops links and avatars that do not point to GitHub', async () => {
    const evil: Store = { ...store, profile: { ...store.profile!, avatarUrl: 'https://track.er/p.png', repos: [repo('bus', 'javascript:alert(1)')] } };
    const d = (await decodeShare(await encodeShare(evil, ai, 'kk')))!;
    expect(d.store.profile!.avatarUrl).toBe('');
    expect(d.store.profile!.repos[0].url).toBe('');
  });
  it.each(['', 'garbage', '%%%', 'AAAA'])('returns null for %j', async (h) => expect(await decodeShare(h)).toBeNull());
  it('refuses a link that unpacks to a huge payload', async () => {
    expect(await decodeShare(await encodeShare(store, { ...ai, summary: 'a'.repeat(400_000) }, 'kk'))).toBeNull();
  });
});
