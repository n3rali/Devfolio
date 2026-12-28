import {
  buildInterviewMessages, buildMatchMessages, buildMessages, buildTranslateMessages,
  parseAiResult, parseMatchResult, parseQuestions, parseTranslatable, parseTranslation,
} from '@/lib/ai';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { fetchReadmes } from '@/lib/readme';
import { loadStore } from '@/lib/store';
import { DOC_LANGS } from '@/lib/types';

export const maxDuration = 60;

const TASKS = ['resume', 'match', 'tailor', 'interview', 'translate'] as const;
const allow = rateLimit(30, 10 * 60_000);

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
  if (!isObj(body)) return err('invalid', 400);
  const lang = DOC_LANGS.find((l) => l === body.lang);
  const task = TASKS.find((t) => t === body.task);
  const job = typeof body.job === 'string' ? body.job.trim() : '';
  if (!lang || !task || job.length > 8000 || (task !== 'resume' && task !== 'translate' && !job)) return err('invalid', 400);
  const source = task === 'translate' ? parseTranslatable(body.source) : null;
  // The store loader already repairs every nested field, so the prompt builders get well-formed data.
  const { profile, form } = loadStore(JSON.stringify({ version: 1, results: {}, profile: body.profile, form: isObj(body.form) ? body.form : {} }));
  if (task === 'translate' ? !source : !form.fullName.trim()) return err('invalid', 400);
  if (!allow(clientIp(request))) return err('limit', 429);

  const repos = (profile?.repos ?? []).filter((r) => form.selectedRepos.includes(r.name)).map((r) => r.name);
  const readmes = profile ? await fetchReadmes(profile.login, repos) : {};
  const messages = {
    resume: () => buildMessages(profile, form, lang, { readmes }),
    tailor: () => buildMessages(profile, form, lang, { readmes, job }),
    match: () => buildMatchMessages(profile, form, lang, job, readmes),
    translate: () => buildTranslateMessages(source!, lang),
    interview: () => buildInterviewMessages(profile, form, lang, job, readmes),
  }[task]();

  try {
    const res = await fetch(`${process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
        messages,
        response_format: { type: 'json_object' },
        temperature: 0.5, max_tokens: 8000,
        thinking: { type: 'disabled' }, // about three times faster; these are writing tasks, not puzzles
      }),
      signal: AbortSignal.timeout(48_000),
    });
    if (!res.ok) return err('ai', 502);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content ?? '';
    const result = {
      resume: () => parseAiResult(content, repos, form),
      tailor: () => parseAiResult(content, repos, form),
      match: () => parseMatchResult(content),
      interview: () => parseQuestions(content),
      translate: () => parseTranslation(content, source!),
    }[task]();
    return result ? Response.json(result) : err('ai', 502);
  } catch {
    return err('ai', 502);
  }
}
