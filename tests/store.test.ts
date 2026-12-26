import { describe, expect, it } from 'vitest';
import { emptyStore, loadStore } from '@/lib/store';
import type { Store } from '@/lib/types';

describe('loadStore', () => {
  it.each([null, '{oops', '{"version":0}', '[]', 'null', '{"version":1,"form":null}'])('returns an empty store for %j', (raw) => {
    expect(loadStore(raw)).toEqual(emptyStore());
  });

  it('round-trips a valid saved store', () => {
    const s: Store = {
      ...emptyStore(),
      form: { ...emptyStore().form, fullName: 'Айгерім', skills: ['React'] },
      results: { kk: { summary: 'x', skills: ['React'], projects: [{ name: 'p', description: 'd' }] } },
      template: 'cards',
    };
    expect(loadStore(JSON.stringify(s))).toEqual(s);
  });
});
