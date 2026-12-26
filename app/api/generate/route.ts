import { buildMatchMessages, buildMessages, parseAiResult, parseMatchResult } from '@/lib/ai';
import { isLang } from '@/lib/i18n';
import { emptyStore } from '@/lib/store';
import type { FormData, Profile } from '@/lib/types';

export const maxDuration = 60;

const err = (error: string, status: number) => Response.json({ error }, { status });
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export async function POST(request: Request) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return err('config', 500);

  const text = await request.text();
  if (text.length > 100_000) return err('invalid', 400);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return err('invalid', 400);
  }
  if (!isObj(body) || typeof body.lang !== 'string' || !isLang(body.lang) || !isObj(body.form)) return err('invalid', 400);
  const profile = isObj(body.profile) && Array.isArray(body.profile.repos) ? (body.profile as Profile) : null;
  const form = { ...emptyStore().form, ...body.form } as FormData;
  if (!Array.isArray(form.selectedRepos)) return err('invalid', 400);
  // Optional vacancy text switches the route to job-match mode.
  const job = typeof body.job === 'string' ? body.job.trim() : null;
  if (body.job !== undefined && (!job || job.length > 8000)) return err('invalid', 400);

  try {
    const res = await fetch(`${process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
        messages: job ? buildMatchMessages(profile, form, body.lang, job) : buildMessages(profile, form, body.lang),
        response_format: { type: 'json_object' },
        temperature: 0.5, max_tokens: 4000,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) return err('ai', 502);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content ?? '';
    const result = job ? parseMatchResult(content) : parseAiResult(content, form.selectedRepos);
    return result ? Response.json(result) : err('ai', 502);
  } catch {
    return err('ai', 502);
  }
}
