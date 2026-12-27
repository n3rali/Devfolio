import { describe, expect, it } from 'vitest';
import { buildMatchMessages, parseMatchResult } from '@/lib/ai';
import { emptyStore } from '@/lib/store';

const form = { ...emptyStore().form, fullName: 'Айгерім', skills: ['React', 'TypeScript'] };
const job = 'Ищем junior frontend-разработчика: React, Redux, английский B1.';

describe('buildMatchMessages', () => {
  it('passes the job text and the candidate data', () => {
    const [sys, user] = buildMatchMessages(null, form, 'ru', job);
    expect(user.content).toContain('Redux');
    expect(user.content).toContain('TypeScript');
    expect(sys.content).toContain('на русском');
  });

  it('writes in Kazakh when asked', () => {
    expect(buildMatchMessages(null, form, 'kk', job)[0].content).toContain('қазақ тілінде');
  });

  it('forbids claiming skills the candidate lacks and specifies the JSON shape', () => {
    const sys = buildMatchMessages(null, form, 'ru', job)[0].content;
    expect(sys).toMatch(/не приписывай/i);
    for (const k of ['"score"', '"matched"', '"missing"', '"tips"', '"coverLetter"']) expect(sys).toContain(k);
  });
});

describe('parseMatchResult', () => {
  const ok = { score: 72.6, matched: ['React'], missing: ['Redux'], tips: ['t1'], coverLetter: '  Здравствуйте!  ' };

  it('normalises a valid answer', () => {
    expect(parseMatchResult(JSON.stringify(ok))).toEqual({ title: '', score: 73, matched: ['React'], missing: ['Redux'], tips: ['t1'], coverLetter: 'Здравствуйте!' });
  });

  it('clamps the score to 0..100', () => {
    expect(parseMatchResult(JSON.stringify({ ...ok, score: 140 }))!.score).toBe(100);
    expect(parseMatchResult(JSON.stringify({ ...ok, score: -5 }))!.score).toBe(0);
  });

  it.each([
    'nope',
    JSON.stringify({ ...ok, score: 'high' }),
    JSON.stringify({ ...ok, coverLetter: ' ' }),
    JSON.stringify({ ...ok, matched: [1] }),
  ])('rejects %s', (t) => {
    expect(parseMatchResult(t)).toBeNull();
  });

  it('caps tips at 5', () => {
    expect(parseMatchResult(JSON.stringify({ ...ok, tips: ['a', 'b', 'c', 'd', 'e', 'f'] }))!.tips).toHaveLength(5);
  });
});
