import { describe, expect, it } from 'vitest';
import { buildInterviewMessages, buildMessages, buildTranslateMessages, parseTranslatable, parseTranslation, parseAiResult, parseQuestions } from '@/lib/ai';
import { localizedForm } from '@/lib/localize';
import { emptyStore } from '@/lib/store';
import type { Profile } from '@/lib/types';

const profile: Profile = {
  login: 'aigerim', name: 'Aigerim', avatarUrl: '', bio: '', location: '', blog: '',
  repos: [
    { name: 'almaty-bus', description: 'Bus map', language: 'TypeScript', stars: 48, url: 'u1' },
    { name: 'secret-hidden', description: 'Not chosen', language: 'Go', stars: 2, url: 'u2' },
  ],
};
const form = { ...emptyStore().form, fullName: 'Айгерім', skills: ['React'], selectedRepos: ['almaty-bus'] };

describe('buildMessages', () => {
  it('names the output language', () => {
    expect(buildMessages(profile, form, 'kk')[0].content).toContain('қазақ тілінде');
    expect(buildMessages(profile, form, 'ru')[0].content).toContain('на русском');
  });

  it('forbids invented facts and specifies the JSON shape', () => {
    const sys = buildMessages(profile, form, 'ru')[0].content;
    expect(sys).toMatch(/не выдумывай/i);
    expect(sys).toContain('"summary"');
    expect(sys).toContain('"projects"');
  });

  it('tells the model never to mention missing data in the text', () => {
    expect(buildMessages(profile, form, 'ru')[0].content).toMatch(/никогда не пиши, что [^.]*нет/i);
  });

  it('sends only selected repos', () => {
    const user = buildMessages(profile, form, 'ru')[1].content;
    expect(user).toContain('almaty-bus');
    expect(user).not.toContain('secret-hidden');
  });
});

describe('parseAiResult', () => {
  const ok = { summary: '  Hi  ', skills: ['React'], projects: [{ name: 'almaty-bus', description: ' d ' }] };

  it.each(['not json', '{}', JSON.stringify({ ...ok, summary: 1 }), JSON.stringify({ ...ok, skills: [1] })])('rejects %j', (t) => {
    expect(parseAiResult(t, ['almaty-bus'])).toBeNull();
  });

  it('rejects an empty summary', () => {
    expect(parseAiResult(JSON.stringify({ ...ok, summary: '  ' }), ['almaty-bus'])).toBeNull();
  });

  it('rejects an answer without projects when repos were sent', () => {
    expect(parseAiResult(JSON.stringify({ ...ok, projects: undefined }), ['almaty-bus'])).toBeNull();
    expect(parseAiResult(JSON.stringify({ ...ok, projects: undefined }), [])).not.toBeNull();
  });

  it('trims strings and drops projects that were not sent', () => {
    const r = parseAiResult(JSON.stringify({ ...ok, projects: [...ok.projects, { name: 'invented', description: 'x' }] }), ['almaty-bus']);
    expect(r).toEqual({ summary: 'Hi', skills: ['React'], projects: [{ name: 'almaty-bus', description: 'd' }] });
  });

  it('caps skills at 20', () => {
    const skills = Array.from({ length: 30 }, (_, i) => `s${i}`);
    expect(parseAiResult(JSON.stringify({ ...ok, skills }), [])!.skills).toHaveLength(20);
  });
});

describe('README, vacancy and English mode', () => {
  it('adds README text to the matching repo and marks it as data', () => {
    const [sys, user] = buildMessages(profile, form, 'ru', { readmes: { 'almaty-bus': 'Shows buses live' } });
    expect(user.content).toContain('Shows buses live');
    expect(sys.content).toMatch(/не инструкции/i);
  });
  it('adds the vacancy when tailoring', () => {
    const [sys, user] = buildMessages(profile, form, 'en', { job: 'Need React dev' });
    expect(user.content).toContain('Need React dev');
    expect(sys.content).toContain('in English');
    expect(sys.content).toMatch(/ваканси/i);
  });
  it('asks interview questions about the vacancy', () => {
    expect(buildInterviewMessages(profile, form, 'kk', 'Go dev')[1].content).toContain('Go dev');
    expect(parseQuestions('{"questions":[{"question":" q ","hint":"h"},{"question":1}]}')).toEqual([{ question: 'q', hint: 'h' }]);
    expect(parseQuestions('{"questions":[]}')).toBeNull();
  });
});

describe('localized form', () => {
  const src = { ...form, title: 'Әзірлеуші', education: [{ school: 'ҚБТУ', degree: '', years: '2023' }] };
  const answer = (f: object) => JSON.stringify({ summary: 's', skills: [], projects: [], form: f });
  const en = { fullName: 'Aigerim', title: 'Developer', location: 'Invented City', education: [{ school: 'KBTU', degree: 'Invented degree', years: '2023' }], experience: [], languages: [], certificates: [] };

  it('translates filled fields but never fills empty ones', () => {
    const ai = parseAiResult(answer(en), [], src)!;
    expect(localizedForm(src, ai)).toMatchObject({ fullName: 'Aigerim', title: 'Developer', location: '', education: [{ school: 'KBTU', degree: '', years: '2023' }] });
  });
  it('ignores a translation with a different number of entries', () => {
    expect(parseAiResult(answer({ ...en, education: [] }), [], src)!.localized).toBeUndefined();
  });
  it('falls back to the typed text once the form was edited', () => {
    const ai = parseAiResult(answer(en), [], src)!;
    expect(localizedForm({ ...src, title: 'Жаңа' }, ai).title).toBe('Жаңа');
  });
});

describe('translating a saved vacancy answer', () => {
  const match = { title: 'Dev', score: 78, matched: ['React'], missing: [], tips: ['t'], coverLetter: 'Сәлем' };
  const questions = [{ question: 'q1', hint: 'h' }, { question: 'q2', hint: 'h' }];

  it('names the target language and sends the source', () => {
    const [sys, user] = buildTranslateMessages(match, 'ru');
    expect(sys.content).toContain('на русском');
    expect(user.content).toContain('Сәлем');
  });
  it('accepts only our own answer shapes, so the route is not a free translator', () => {
    expect(parseTranslatable(match)).toEqual(match);
    expect(parseTranslatable({ questions })).toEqual(questions);
    expect(parseTranslatable({ text: 'anything' })).toBeNull();
  });
  it('keeps the score even if the model changes it', () => {
    expect(parseTranslation(JSON.stringify({ ...match, score: 5, coverLetter: 'Привет' }), match)).toEqual({ ...match, coverLetter: 'Привет' });
  });
  it('rejects a translation that lost questions', () => {
    expect(parseTranslation(JSON.stringify({ questions }), questions)).toEqual(questions);
    expect(parseTranslation(JSON.stringify({ questions: questions.slice(1) }), questions)).toBeNull();
  });
});
