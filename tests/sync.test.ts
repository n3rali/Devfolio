import { describe, expect, it } from 'vitest';
import { formatCode, hasData, mergeStores, newCode, openStore, parseCode, sealStore, syncKeys } from '@/lib/sync';
import { emptyStore } from '@/lib/store';
import type { Job, Store } from '@/lib/types';

const match = { title: 'T', score: 50, matched: [], missing: [], tips: [], coverLetter: 'l' };
const job = (id: string, status: Job['status'] = 'saved'): Job => ({ id, text: id, status, createdAt: '', match: { kk: match }, questions: {}, tailored: {} });
const store = (over: Partial<Store> = {}): Store => ({ ...emptyStore(), form: { ...emptyStore().form, fullName: 'Айгерім' }, ...over });

describe('recovery code', () => {
  it('is 24 Crockford characters in groups of four and parses back', () => {
    const code = newCode();
    expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){5}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(parseCode(code)).toBe(code);
  });
  it('forgives case, spaces, dashes, look-alike letters and a pasted link', () => {
    const code = formatCode('0123456789ABCDEFGHJKMNPQ');
    expect(parseCode(' 0123 4567-89ab cdef ghjk mnpq ')).toBe(code);
    expect(parseCode('O123456789ABCDEFGHJKMNPQ'.replace('1', 'l'))).toBe(code);
    expect(parseCode(`https://x.kz/kk/profile#${code}`)).toBe(code);
  });
  it.each(['', 'short', '0123456789ABCDEFGHJKMNPU', '0123456789ABCDEFGHJKMNPQR'])('rejects %j', (c) => expect(parseCode(c)).toBeNull());
});

describe('encryption', () => {
  it('derives the same storage id on every device and a different one per code', async () => {
    const code = newCode();
    expect((await syncKeys(code)).id).toMatch(/^[0-9a-f]{32}$/);
    expect((await syncKeys(code)).id).toBe((await syncKeys(code)).id);
    expect((await syncKeys(newCode())).id).not.toBe((await syncKeys(code)).id);
  });
  it('round-trips the store and keeps names unreadable to the server', async () => {
    const { key } = await syncKeys(newCode());
    const sealed = await sealStore(store({ jobs: [job('a')] }), key);
    expect(sealed).toMatch(/^[\w-]+$/);
    expect(sealed).not.toContain('Айгерім');
    expect(await openStore(sealed, key)).toEqual(store({ jobs: [job('a')] }));
  });
  it('returns null for another code or damaged data', async () => {
    const sealed = await sealStore(store(), (await syncKeys(newCode())).key);
    const other = (await syncKeys(newCode())).key;
    expect(await openStore(sealed, other)).toBeNull();
    expect(await openStore(sealed.slice(0, -4) + 'AAAA', (await syncKeys(newCode())).key)).toBeNull();
    expect(await openStore('%%%', other)).toBeNull();
  });
});

describe('mergeStores', () => {
  it('keeps the first store and adds vacancies and texts only the second has', () => {
    const ai = { summary: 's', skills: [], projects: [] };
    const a = store({ jobs: [job('1', 'applied'), job('2')], results: { kk: ai } });
    const b = store({ form: { ...emptyStore().form, fullName: 'Other' }, jobs: [job('2', 'offer'), job('3')], results: { kk: { ...ai, summary: 'old' }, en: ai } });
    const m = mergeStores(a, b);
    expect(m.form.fullName).toBe('Айгерім');
    expect(m.jobs.map((j) => [j.id, j.status])).toEqual([['1', 'applied'], ['2', 'saved'], ['3', 'saved']]);
    expect(m.results).toEqual({ kk: ai, en: ai });
  });
  it('does not bring back a vacancy removed on either device', () => {
    const mine = store({ jobs: [job('1')], removedJobs: ['2'] });
    const other = store({ jobs: [job('2'), job('3')], removedJobs: ['1'] });
    for (const m of [mergeStores(mine, other), mergeStores(other, mine)]) {
      expect(m.jobs.map((j) => j.id)).toEqual(['3']);
      expect([...m.removedJobs].sort()).toEqual(['1', '2']);
    }
  });
});

it('hasData tells an empty browser from a used one', () => {
  expect(hasData(emptyStore())).toBe(false);
  expect(hasData(store())).toBe(true);
  expect(hasData({ ...emptyStore(), jobs: [job('1')] })).toBe(true);
});
