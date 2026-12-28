import type { Dict } from './i18n';
import type { AiResult, DocLang, FormData, MatchResult, Profile, Question } from './types';

export type ErrorKey = keyof Dict['errors'];

const AI_ERRORS: Record<string, ErrorKey> = { ai: 'ai_failed', config: 'ai_not_configured', invalid: 'bad_request', limit: 'ai_limit' };
const GITHUB_ERRORS: Record<string, ErrorKey> = {
  invalid: 'invalid_input', notFound: 'github_not_found', rateLimit: 'github_rate_limit', upstream: 'github_failed',
};

async function call<T>(url: string, errors: Record<string, ErrorKey>, fallback: ErrorKey, init?: RequestInit): Promise<T | ErrorKey> {
  try {
    const res = await fetch(url, init);
    const data = await res.json();
    return res.ok ? (data as T) : (errors[data.error] ?? fallback);
  } catch {
    return 'network';
  }
}

const generate = <T,>(body: object) => call<T>('/api/generate', AI_ERRORS, 'ai_failed', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

type Tasks = { resume: AiResult; tailor: AiResult; match: MatchResult; interview: Question[] };

/** Calls /api/generate; returns the result or a dictionary error key. */
export async function requestAi<T extends keyof Tasks>(task: T, profile: Profile | null, form: FormData, lang: DocLang, job?: string): Promise<Tasks[T] | ErrorKey> {
  if (!form.fullName.trim()) return 'bad_request';
  return generate<Tasks[T]>({ task, profile, form, lang, job });
}

/** The same saved answer in another language; cheaper than a new analysis and keeps its score. */
export const requestTranslation = <T extends MatchResult | Question[]>(source: T, lang: DocLang) =>
  generate<T>({ task: 'translate', lang, source: Array.isArray(source) ? { questions: source } : source });

export const requestProfile = (user: string) =>
  call<Profile>(`/api/github?user=${encodeURIComponent(user)}`, GITHUB_ERRORS, 'github_failed');
