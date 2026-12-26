import type { Dict } from './i18n';
import type { AiResult, FormData, Lang, MatchResult, Profile } from './types';

export type ErrorKey = keyof Dict['errors'];

const AI_ERRORS: Record<string, ErrorKey> = { ai: 'ai_failed', config: 'ai_not_configured', invalid: 'bad_request' };

async function post<T>(body: object): Promise<T | ErrorKey> {
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return res.ok ? (data as T) : (AI_ERRORS[data.error] ?? 'ai_failed');
  } catch {
    return 'network';
  }
}

/** Calls /api/generate; returns the result or a dictionary error key. */
export async function requestAi(profile: Profile | null, form: FormData, lang: Lang): Promise<AiResult | ErrorKey> {
  if (!form.fullName.trim()) return 'bad_request';
  return post<AiResult>({ profile, form, lang });
}

/** Same route in job-match mode: compares the candidate with a vacancy text. */
export const requestMatch = (profile: Profile | null, form: FormData, lang: Lang, job: string) =>
  post<MatchResult>({ profile, form, lang, job });
