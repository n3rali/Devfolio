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

  it('drops broken jobs and keeps good ones', () => {
    const match = { title: 'T', score: 1, matched: [], missing: [], tips: [], coverLetter: 'l' };
    const raw = JSON.stringify({ ...emptyStore(), jobs: [{ id: '1' }, null, { id: '2', text: 't', status: 'weird', createdAt: '', match }] });
    expect(loadStore(raw).jobs).toEqual([{ id: '2', text: 't', status: 'saved', createdAt: '', match }]);
  });

  it('round-trips a valid saved store', () => {
    const s: Store = {
      ...emptyStore(),
      form: { ...emptyStore().form, fullName: 'Айгерім', skills: ['React'] },
      results: { kk: { summary: 'x', skills: ['React'], projects: [{ name: 'p', description: 'd' }] } },
      template: 'cards',
      resumeTemplate: 'harvard',
      jobs: [{
        id: '1', text: 'job', status: 'applied', createdAt: '2026-12-27', match: { title: 'Dev', score: 50, matched: ['a'], missing: [], tips: [], coverLetter: 'l' },
        questions: [{ question: 'q', hint: 'h' }],
        tailored: { lang: 'en', ai: { summary: 's', skills: [], projects: [] } },
      }],
    };
    expect(loadStore(JSON.stringify(s))).toEqual(s);
  });
});
