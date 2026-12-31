import type { FormData, Profile } from './types';

export type GhUser = { login: string; name: string | null; avatar_url: string; bio: string | null; location: string | null; blog: string | null };
export type GhRepo = { name: string; description: string | null; language: string | null; stargazers_count: number; html_url: string; fork: boolean; homepage?: string | null; topics?: string[]; pushed_at?: string | null };

const LOGIN = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export const isLogin = (s: string) => LOGIN.test(s);

/** Accepts a bare login, "@login" or a github.com profile URL; anything else is null. */
export function parseGithubInput(input: string): string | null {
  let s = input.trim().replace(/^@/, '');
  if (s.includes('/') || s.includes('.')) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    } catch {
      return null;
    }
    if (!['github.com', 'www.github.com'].includes(url.hostname.toLowerCase())) return null;
    s = url.pathname.split('/').filter(Boolean)[0] ?? '';
  }
  return LOGIN.test(s) ? s : null;
}

export function mapGithub(user: GhUser, repos: GhRepo[]): Profile {
  return {
    login: user.login,
    name: user.name || user.login,
    avatarUrl: user.avatar_url,
    bio: user.bio ?? '',
    location: user.location ?? '',
    blog: user.blog ?? '',
    repos: repos
      .filter((r) => !r.fork)
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .map((r) => ({ name: r.name, description: r.description, language: r.language, stars: r.stargazers_count, url: r.html_url,
        ...(r.homepage && { homepage: r.homepage }), ...(r.topics?.length && { topics: r.topics }), ...(r.pushed_at && { pushedAt: r.pushed_at }) })),
  };
}

export const MAX_REPOS = 6;

/** True when loading login does not switch to another person: no profile yet, or the same one again. */
export const isSamePerson = (prevLogin: string | undefined, login: string) => !prevLogin || prevLogin.toLowerCase() === login.toLowerCase();

/**
 * Merges a loaded GitHub profile into the form. Same login: fills only empty fields so manual edits survive.
 * Different login: GitHub-derived fields are replaced so two people's data never mix.
 */
export function prefill(form: FormData, p: Profile, prevLogin: string | undefined): FormData {
  const keep = isSamePerson(prevLogin, p.login);
  const languages = [...new Set(p.repos.map((r) => r.language).filter((l): l is string => !!l))];
  const pick = <T,>(current: T, fresh: T, empty: boolean) => (keep && !empty ? current : fresh);
  return {
    ...form,
    fullName: pick(form.fullName, p.name, !form.fullName),
    location: pick(form.location, p.location, !form.location),
    link: pick(form.link, p.blog || `github.com/${p.login}`, !form.link),
    skills: pick(form.skills, languages, !form.skills.length),
    selectedRepos: p.repos.slice(0, MAX_REPOS).map((r) => r.name),
  };
}
