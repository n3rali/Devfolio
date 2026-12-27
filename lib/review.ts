import type { Profile, Repo } from './types';

export type CheckId = 'name' | 'bio' | 'location' | 'link' | 'count' | 'descriptions' | 'readme' | 'topics' | 'demo' | 'active';
export type Check = { id: CheckId; ok: boolean; weight: number; repos: string[] };

const ACTIVE_MS = 90 * 24 * 3600 * 1000;

/** Scores what a recruiter sees on the profile page and on the six most starred repos. */
export function reviewProfile(p: Profile, now = new Date()): { score: number; checks: Check[] } {
  const own = p.repos.filter((r) => r.name.toLowerCase() !== p.login.toLowerCase());
  const top = own.slice(0, 6);
  const failing = (ok: (r: Repo) => boolean) => top.filter((r) => !ok(r)).map((r) => r.name);
  const check = (id: CheckId, weight: number, ok: boolean, repos: string[] = []): Check => ({ id, weight, ok, repos });
  const every = (id: CheckId, weight: number, ok: (r: Repo) => boolean) => {
    const bad = failing(ok);
    return check(id, weight, top.length > 0 && bad.length === 0, bad);
  };

  const checks = [
    check('name', 10, p.name !== p.login),
    check('bio', 10, !!p.bio.trim()),
    check('location', 5, !!p.location.trim()),
    check('link', 10, !!p.blog.trim()),
    check('count', 10, own.length >= 3),
    every('descriptions', 15, (r) => !!r.description),
    every('readme', 15, (r) => r.hasReadme !== false),
    check('topics', 5, top.some((r) => !!r.topics?.length)),
    check('demo', 10, top.some((r) => !!r.homepage)),
    check('active', 10, p.repos.some((r) => !!r.pushedAt && now.getTime() - Date.parse(r.pushedAt) < ACTIVE_MS)),
  ];
  const total = checks.reduce((n, c) => n + c.weight, 0);
  return { score: Math.round((100 * checks.reduce((n, c) => n + (c.ok ? c.weight : 0), 0)) / total), checks };
}
