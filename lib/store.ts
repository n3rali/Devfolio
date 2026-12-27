import { JOB_STATUSES, type AiResult, type FormData, type Job, type MatchResult, type Profile, type Question, type Repo, type Store } from './types';

export const STORAGE_KEY = 'devfolio:v1';

export const emptyStore = (): Store => ({
  version: 1,
  profile: null,
  form: { fullName: '', title: '', location: '', email: '', phone: '', link: '', skills: [], education: [], experience: [], languages: [], certificates: [], selectedRepos: [] },
  results: {},
  jobs: [],
  template: 'minimal',
  resumeTemplate: 'modern',
});

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

const str = (x: unknown) => (typeof x === 'string' ? x : '');
// Share links carry data from strangers, so pictures and repo links must stay on GitHub
const only = (x: unknown, prefix: string) => (str(x).startsWith(prefix) ? str(x) : '');
const strArr = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
const objArr = <K extends string>(x: unknown, keys: K[]) =>
  (Array.isArray(x) ? x.filter(isObj) : []).map((o) => Object.fromEntries(keys.map((k) => [k, str(o[k])])) as Record<K, string>);

export const isAiResult = (x: unknown): x is AiResult =>
  isObj(x) && typeof x.summary === 'string' && Array.isArray(x.skills) && x.skills.every((v) => typeof v === 'string') &&
  Array.isArray(x.projects) && x.projects.every((p) => isObj(p) && typeof p.name === 'string' && typeof p.description === 'string');

const isStrings = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');
const isMatch = (x: unknown): x is MatchResult =>
  isObj(x) && typeof x.title === 'string' && typeof x.score === 'number' && isStrings(x.matched) && isStrings(x.missing) && isStrings(x.tips) && typeof x.coverLetter === 'string';
const isQuestions = (x: unknown): x is Question[] =>
  Array.isArray(x) && x.every((q) => isObj(q) && typeof q.question === 'string' && typeof q.hint === 'string');

function loadJobs(x: unknown): Job[] {
  return (Array.isArray(x) ? x : []).filter((j) => isObj(j) && typeof j.id === 'string' && typeof j.text === 'string' && isMatch(j.match)).map((j) => ({
    id: j.id, text: j.text, createdAt: str(j.createdAt), match: j.match,
    status: JOB_STATUSES.find((s) => s === j.status) ?? 'saved',
    ...(isQuestions(j.questions) && { questions: j.questions }),
    ...(isObj(j.tailored) && ['kk', 'ru', 'en'].includes(str(j.tailored.lang)) && isAiResult(j.tailored.ai) && { tailored: j.tailored as Job['tailored'] }),
  }));
}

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
    languages: objArr(f.languages, ['name', 'level']),
    certificates: objArr(f.certificates, ['name', 'issuer', 'year']),
  };
  const profile: Profile | null = isObj(p) && typeof p.login === 'string' && p.login && Array.isArray(p.repos)
    ? {
        login: p.login, name: str(p.name) || p.login, avatarUrl: only(p.avatarUrl, 'https://avatars.githubusercontent.com/'), bio: str(p.bio), location: str(p.location), blog: str(p.blog),
        repos: p.repos.filter((r) => isObj(r) && typeof r.name === 'string')
          .map((r): Repo => ({
            name: r.name, description: str(r.description) || null, language: str(r.language) || null, stars: Number(r.stars) || 0, url: only(r.url, 'https://github.com/'),
            ...(str(r.homepage) && { homepage: str(r.homepage) }), ...(isStrings(r.topics) && { topics: r.topics }),
            ...(str(r.pushedAt) && { pushedAt: str(r.pushedAt) }), ...(typeof r.hasReadme === 'boolean' && { hasReadme: r.hasReadme }),
          })),
      }
    : null;
  const results: Store['results'] = {};
  for (const l of ['kk', 'ru', 'en'] as const) if (isAiResult(s.results[l])) results[l] = s.results[l];

  return { version: 1, profile, form, results, jobs: loadJobs(s.jobs), template: s.template === 'cards' ? 'cards' : 'minimal',
    resumeTemplate: s.resumeTemplate === 'harvard' ? 'harvard' : 'modern' };
}
