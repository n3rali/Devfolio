import type { Dict } from './i18n';
import type { AiResult, FormData, Lang, Profile } from './types';

export type ErrorKey = keyof Dict['errors'];

const AI_ERRORS: Record<string, ErrorKey> = { ai: 'ai_failed', config: 'ai_not_configured', invalid: 'bad_request' };

/** Calls /api/generate; returns the result or a dictionary error key. */
export async function requestAi(profile: Profile | null, form: FormData, lang: Lang): Promise<AiResult | ErrorKey> {
  if (!form.fullName.trim()) return 'bad_request';
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, form, lang }),
    });
    const data = await res.json();
    return res.ok ? (data as AiResult) : (AI_ERRORS[data.error] ?? 'ai_failed');
  } catch {
    return 'network';
  }
}
