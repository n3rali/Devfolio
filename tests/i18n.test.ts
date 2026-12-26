import { describe, expect, it } from 'vitest';
import { getDictionary, isLang } from '@/lib/i18n';

function keys(o: unknown, prefix = ''): string[] {
  if (typeof o !== 'object' || o === null) return [prefix];
  return Object.entries(o).flatMap(([k, v]) => keys(v, `${prefix}.${k}`)).sort();
}

describe('i18n', () => {
  it('accepts only kk and ru', () => {
    expect(isLang('kk')).toBe(true);
    expect(isLang('ru')).toBe(true);
    expect(isLang('en')).toBe(false);
  });

  it('kk and ru dictionaries have identical keys', async () => {
    expect(keys(await getDictionary('kk'))).toEqual(keys(await getDictionary('ru')));
  });
});
