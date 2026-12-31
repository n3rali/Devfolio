import { describe, expect, it } from 'vitest';
import { isSamePerson, mapGithub, parseGithubInput, prefill, type GhRepo, type GhUser } from '@/lib/github';
import { emptyStore } from '@/lib/store';

describe('parseGithubInput', () => {
  it.each(['octocat', ' @octocat ', 'https://github.com/octocat/', 'github.com/octocat?tab=repositories', 'http://www.github.com/octocat'])(
    'extracts login from %j',
    (input) => expect(parseGithubInput(input)).toBe('octocat'),
  );

  it.each(['', 'https://evil.com/octocat', 'bad name', '-bad', 'a'.repeat(40), 'github.com/', 'a--b'])(
    'rejects %j',
    (input) => expect(parseGithubInput(input)).toBeNull(),
  );
});

const user: GhUser = { login: 'octocat', name: null, avatar_url: 'https://a/x.png', bio: null, location: null, blog: null };
const repo = (name: string, stars: number, fork = false): GhRepo => ({
  name, description: null, language: 'TS', stargazers_count: stars, html_url: `https://github.com/octocat/${name}`, fork,
});

describe('mapGithub', () => {
  it('drops forks and sorts repos by stars descending', () => {
    const p = mapGithub(user, [repo('low', 1), repo('forked', 99, true), repo('high', 10)]);
    expect(p.repos.map((r) => r.name)).toEqual(['high', 'low']);
    expect(p.repos[0]).toEqual({ name: 'high', description: null, language: 'TS', stars: 10, url: 'https://github.com/octocat/high' });
  });

  it('fills null user fields with login or empty strings', () => {
    expect(mapGithub(user, [])).toEqual({
      login: 'octocat', name: 'octocat', avatarUrl: 'https://a/x.png', bio: '', location: '', blog: '', repos: [],
    });
  });
});

it('isSamePerson ignores case and treats a missing profile as the same person', () => {
  expect(isSamePerson('Octocat', 'octocat')).toBe(true);
  expect(isSamePerson(undefined, 'octocat')).toBe(true);
  expect(isSamePerson('someone', 'octocat')).toBe(false);
});

describe('prefill', () => {
  const p = (login: string, name: string) => ({ login, name, avatarUrl: '', bio: '', location: `${name} city`, blog: '', repos: [{ name: 'r', description: null, language: 'Go', stars: 1, url: '' }] });

  it('fills empty fields and keeps manual ones for the same login', () => {
    const f = prefill({ ...emptyStore().form, fullName: 'Typed', email: 'a@b.kz' }, p('a', 'A'), 'a');
    expect(f).toMatchObject({ fullName: 'Typed', email: 'a@b.kz', location: 'A city', link: 'github.com/a', skills: ['Go'], selectedRepos: ['r'] });
  });

  it('replaces GitHub-derived fields when the login changes', () => {
    const fromA = prefill(emptyStore().form, p('a', 'A'), undefined);
    const f = prefill({ ...fromA, email: 'a@b.kz' }, p('b', 'B'), 'a');
    expect(f).toMatchObject({ fullName: 'B', location: 'B city', link: 'github.com/b', skills: ['Go'], email: 'a@b.kz' });
  });
});
