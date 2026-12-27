import { describe, expect, it } from 'vitest';
import { reviewProfile } from '@/lib/review';
import type { Profile, Repo } from '@/lib/types';

const now = new Date('2026-12-27');
const repo = (name: string, over: Partial<Repo> = {}): Repo => ({
  name, description: 'd', language: 'TS', stars: 0, url: '', homepage: 'https://x.kz', topics: ['web'], pushedAt: '2026-12-01T00:00:00Z', hasReadme: true, ...over,
});
const full: Profile = { login: 'aig', name: 'Aigerim', avatarUrl: '', bio: 'dev', location: 'Almaty', blog: 'x.kz', repos: [repo('a'), repo('b'), repo('c')] };

describe('reviewProfile', () => {
  it('gives 100 to a complete profile', () => {
    expect(reviewProfile(full, now)).toMatchObject({ score: 100 });
  });

  it('gives 0 to an empty profile without crashing', () => {
    expect(reviewProfile({ ...full, name: 'aig', bio: '', location: '', blog: '', repos: [] }, now).score).toBe(0);
  });

  it('names the repos that need work', () => {
    const { checks } = reviewProfile({ ...full, repos: [repo('a'), repo('b', { description: null }), repo('c', { hasReadme: false })] }, now);
    expect(checks.find((c) => c.id === 'descriptions')).toMatchObject({ ok: false, repos: ['b'] });
    expect(checks.find((c) => c.id === 'readme')).toMatchObject({ ok: false, repos: ['c'] });
  });

  it('flags a profile with no recent activity', () => {
    const old = full.repos.map((r) => ({ ...r, pushedAt: '2026-01-01T00:00:00Z' }));
    expect(reviewProfile({ ...full, repos: old }, now).checks.find((c) => c.id === 'active')!.ok).toBe(false);
  });
});
