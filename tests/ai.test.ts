import { describe, expect, it } from 'vitest';
import { buildMessages, parseAiResult } from '@/lib/ai';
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
