import type { AiResult, FormData, Lang, MatchResult, Profile } from './types';

type Message = { role: 'system' | 'user'; content: string };

const LANG_RULE: Record<Lang, string> = {
  kk: 'Весь текст пиши на казахском языке, кириллицей (қазақ тілінде, әдеби тілмен). Названия технологий и репозиториев не переводи.',
  ru: 'Весь текст пиши на русском языке. Названия технологий и репозиториев не переводи.',
};

export function buildMessages(profile: Profile | null, form: FormData, lang: Lang): Message[] {
  const system = [
    'Ты помогаешь начинающему разработчику оформить портфолио и резюме.',
    LANG_RULE[lang],
    'Не выдумывай факты: используй только данные пользователя ниже. Не добавляй навыки, места работы, цифры и достижения, которых нет в данных.',
    'Тон: спокойный, конкретный, без штампов вроде «страстный» и «увлечённый». Резюме — от первого лица, 2–4 предложения.',
    'Ответь строго JSON-объектом такого вида:',
    '{"summary": "текст о себе", "skills": ["навык", ...], "projects": [{"name": "точное имя репозитория", "description": "1–2 предложения о проекте"}]}',
    'skills — только из списка навыков пользователя и языков его репозиториев, не больше 20. projects — только из переданных репозиториев, имя без изменений.',
    'Если у репозитория нет описания, опиши его коротко по имени и языку. Никогда не пиши, что описания или данных нет.',
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify(candidate(profile, form)) },
  ];
}

/** The facts about the candidate the model may use: manual form data plus the selected repos. */
function candidate(profile: Profile | null, form: FormData) {
  const repos = (profile?.repos ?? [])
    .filter((r) => form.selectedRepos.includes(r.name))
    .map(({ name, description, language, stars }) => ({ name, description, language, stars }));
  return {
    name: form.fullName || profile?.name,
    title: form.title,
    location: form.location || profile?.location,
    githubBio: profile?.bio,
    skills: form.skills,
    education: form.education,
    experience: form.experience,
    repos,
  };
}

export function buildMatchMessages(profile: Profile | null, form: FormData, lang: Lang, job: string): Message[] {
  const system = [
    'Ты помогаешь начинающему разработчику откликнуться на вакансию.',
    LANG_RULE[lang],
    'Сравни данные кандидата с текстом вакансии. Не приписывай кандидату навыки и опыт, которых нет в его данных.',
    'score — целое число 0–100: насколько кандидат подходит. matched — требования вакансии, которые у кандидата есть. missing — важные требования, которых нет.',
    'tips — до 3 конкретных советов, что подчеркнуть или подтянуть. coverLetter — сопроводительное письмо от первого лица, 120–180 слов, только реальные факты кандидата, без штампов.',
    'Ответь строго JSON-объектом:',
    '{"score": 0, "matched": ["..."], "missing": ["..."], "tips": ["..."], "coverLetter": "..."}',
  ].join('\n');
  return [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify({ candidate: candidate(profile, form), vacancy: job }) },
  ];
}

const isStrArray = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string');

/** Validates the model's JSON; null means the answer is unusable. */
export function parseAiResult(text: string, allowedRepos: string[]): AiResult | null {
  let o: unknown;
  try {
    o = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof o !== 'object' || o === null) return null;
  const { summary, skills, projects } = o as Record<string, unknown>;
  if (typeof summary !== 'string' || !summary.trim() || !isStrArray(skills)) return null;
  if (allowedRepos.length > 0 && !Array.isArray(projects)) return null;

  return {
    summary: summary.trim(),
    skills: skills.map((s) => s.trim()).filter(Boolean).slice(0, 20),
    projects: (Array.isArray(projects) ? projects : [])
      .filter((p): p is { name: string; description: string } =>
        typeof p?.name === 'string' && typeof p?.description === 'string' && allowedRepos.includes(p.name))
      .map((p) => ({ name: p.name, description: p.description.trim() })),
  };
}

/** Validates the job-match answer; null means unusable. */
export function parseMatchResult(text: string): MatchResult | null {
  let o: unknown;
  try {
    o = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof o !== 'object' || o === null) return null;
  const { score, matched, missing, tips, coverLetter } = o as Record<string, unknown>;
  if (typeof score !== 'number' || !Number.isFinite(score)) return null;
  if (!isStrArray(matched) || !isStrArray(missing) || !isStrArray(tips)) return null;
  if (typeof coverLetter !== 'string' || !coverLetter.trim()) return null;
  const clean = (a: string[], n: number) => a.map((x) => x.trim()).filter(Boolean).slice(0, n);
  return {
    score: Math.min(100, Math.max(0, Math.round(score))),
    matched: clean(matched, 15),
    missing: clean(missing, 15),
    tips: clean(tips, 5),
    coverLetter: coverLetter.trim(),
  };
}
