import type { Store } from './types';

export const STORAGE_KEY = 'devfolio:v1';

export const emptyStore = (): Store => ({
  version: 1,
  profile: null,
  form: { fullName: '', title: '', location: '', email: '', phone: '', link: '', skills: [], education: [], experience: [], selectedRepos: [] },
  results: {},
  template: 'minimal',
});

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Never throws: anything unreadable or from another version becomes an empty store. */
export function loadStore(raw: string | null): Store {
  try {
    const s: unknown = JSON.parse(raw ?? '');
    if (isObj(s) && s.version === 1 && isObj(s.form) && isObj(s.results)) {
      const base = emptyStore();
      return { ...base, ...s, form: { ...base.form, ...s.form } } as Store;
    }
  } catch {}
  return emptyStore();
}
