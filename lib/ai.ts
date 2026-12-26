import type { AiResult, FormData, Lang, Profile } from './types';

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

  const repos = (profile?.repos ?? [])
    .filter((r) => form.selectedRepos.includes(r.name))
    .map(({ name, description, language, stars }) => ({ name, description, language, stars }));

  const data = {
    name: form.fullName || profile?.name,
    title: form.title,
    location: form.location || profile?.location,
    githubBio: profile?.bio,
    skills: form.skills,
    education: form.education,
    experience: form.experience,
    repos,
  };

  return [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify(data) },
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
