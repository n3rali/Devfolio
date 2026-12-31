import { describe, expect, it } from 'vitest';
import { emptyStore, loadStore } from '@/lib/store';
import type { Store } from '@/lib/types';

describe('loadStore', () => {
  it.each([null, '{oops', '{"version":0}', '[]', 'null', '{"version":1,"form":null}'])('returns an empty store for %j', (raw) => {
    expect(loadStore(raw)).toEqual(emptyStore());
  });

  it.each([
    '{"version":1,"form":{"skills":null,"education":"x"},"results":{}}',
    '{"version":1,"profile":{},"form":{},"results":{}}',
    '{"version":1,"form":{},"results":{"ru":{}},"template":"weird","resumeTemplate":"weird"}',
  ])('repairs broken nested data in %s', (raw) => {
    expect(loadStore(raw)).toEqual(emptyStore());
  });

  const match = (coverLetter: string) => ({ title: 'T', score: 1, matched: [], missing: [], tips: [], coverLetter });
  const jobsOf = (...jobs: unknown[]) => loadStore(JSON.stringify({ ...emptyStore(), jobs })).jobs;

  it('drops broken jobs and broken language versions, keeps good ones', () => {
    expect(jobsOf({ id: '1' }, null, { id: '2', text: 't', status: 'weird', createdAt: '', match: { ru: match('l'), kk: { score: 1 } } }))
      .toEqual([{ id: '2', text: 't', status: 'saved', createdAt: '', match: { ru: match('l') }, questions: {}, tailored: {} }]);
  });

  it.each([['kk', 'Сәлеметсіз бе'], ['ru', 'Здравствуйте'], ['en', 'Hello']])('files a job saved before language versions under %s', (lang, letter) => {
    const ai = { summary: 's', skills: [], projects: [] };
    const questions = [{ question: letter, hint: '' }];
    expect(jobsOf({ id: '1', text: 't', status: 'applied', createdAt: '', match: match(letter), questions, tailored: { lang: 'en', ai } })[0])
      .toMatchObject({ match: { [lang]: match(letter) }, questions: { [lang]: questions }, tailored: { en: ai } });
  });

  it('round-trips a valid saved store', () => {
    const s: Store = {
      ...emptyStore(),
      form: { ...emptyStore().form, fullName: 'Айгерім', skills: ['React'] },
      results: { kk: { summary: 'x', skills: ['React'], projects: [{ name: 'p', description: 'd' }] } },
      template: 'cards',
      resumeTemplate: 'harvard',
      jobDraft: 'half a vacancy',
      removedJobs: ['old'],
      jobs: [{
        id: '1', text: 'job', status: 'applied', createdAt: '2026-12-27',
        match: { kk: { title: 'Dev', score: 50, matched: ['a'], missing: [], tips: [], coverLetter: 'l' } },
        questions: { ru: [{ question: 'q', hint: 'h' }] },
        tailored: { en: { summary: 's', skills: [], projects: [] } },
      }],
    };
    expect(loadStore(JSON.stringify(s))).toEqual(s);
  });
});
