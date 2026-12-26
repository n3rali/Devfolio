import { describe, expect, it } from 'vitest';
import { mapGithub, parseGithubInput, type GhRepo, type GhUser } from '@/lib/github';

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
