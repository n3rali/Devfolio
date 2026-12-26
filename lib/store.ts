import type { AiResult, FormData, Profile, Store } from './types';

export const STORAGE_KEY = 'devfolio:v1';

export const emptyStore = (): Store => ({
  version: 1,
  profile: null,
  form: { fullName: '', title: '', location: '', email: '', phone: '', link: '', skills: [], education: [], experience: [], selectedRepos: [] },
  results: {},
  template: 'minimal',
  resumeTemplate: 'modern',
});

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

const str = (x: unknown) => (typeof x === 'string' ? x : '');
const strArr = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
const objArr = <K extends string>(x: unknown, keys: K[]) =>
  (Array.isArray(x) ? x.filter(isObj) : []).map((o) => Object.fromEntries(keys.map((k) => [k, str(o[k])])) as Record<K, string>);

const isAiResult = (x: unknown): x is AiResult =>
  isObj(x) && typeof x.summary === 'string' && Array.isArray(x.skills) && x.skills.every((v) => typeof v === 'string') &&
  Array.isArray(x.projects) && x.projects.every((p) => isObj(p) && typeof p.name === 'string' && typeof p.description === 'string');

/** Never throws: anything unreadable, from another version or malformed inside becomes empty. */
export function loadStore(raw: string | null): Store {
  const base = emptyStore();
  let s: unknown;
  try {
    s = JSON.parse(raw ?? '');
  } catch {
    return base;
  }
  if (!isObj(s) || s.version !== 1 || !isObj(s.form) || !isObj(s.results)) return base;

  const f = s.form;
  const p = s.profile;
  const form: FormData = {
    fullName: str(f.fullName), title: str(f.title), location: str(f.location), email: str(f.email), phone: str(f.phone), link: str(f.link),
    skills: strArr(f.skills), selectedRepos: strArr(f.selectedRepos),
    education: objArr(f.education, ['school', 'degree', 'years']),
    experience: objArr(f.experience, ['company', 'role', 'period', 'description']),
  };
  const profile: Profile | null = isObj(p) && typeof p.login === 'string' && p.login && Array.isArray(p.repos)
    ? {
        login: p.login, name: str(p.name) || p.login, avatarUrl: str(p.avatarUrl), bio: str(p.bio), location: str(p.location), blog: str(p.blog),
        repos: p.repos.filter((r) => isObj(r) && typeof r.name === 'string')
          .map((r) => ({ name: r.name, description: str(r.description) || null, language: str(r.language) || null, stars: Number(r.stars) || 0, url: str(r.url) })),
      }
    : null;
  const results: Store['results'] = {};
  for (const l of ['kk', 'ru'] as const) if (isAiResult(s.results[l])) results[l] = s.results[l];

  return { version: 1, profile, form, results, template: s.template === 'cards' ? 'cards' : 'minimal',
    resumeTemplate: s.resumeTemplate === 'harvard' ? 'harvard' : 'modern' };
}
