import { describe, expect, it } from 'vitest';
import { toMarkdown, toWordHtml } from '@/lib/export';
import { rateLimit } from '@/lib/rateLimit';
import { emptyStore } from '@/lib/store';

const s = { about: 'About', skills: 'Skills', projects: 'Projects', experience: 'Experience', education: 'Education', contacts: 'Contacts', languages: 'Languages', certificates: 'Certificates', stack: 'Stack' };

it('writes a GitHub profile README', () => {
  const form = { ...emptyStore().form, fullName: 'Aigerim', title: 'Dev', email: 'a@b.kz' };
  const profile = { login: 'a', name: 'A', avatarUrl: '', bio: '', location: '', blog: '', repos: [{ name: 'bus', description: '', language: 'TS', stars: 1, url: 'https://github.com/a/bus' }] };
  const md = toMarkdown({ form, profile, ai: { summary: 'Hi', skills: ['React', 'TS'], projects: [{ name: 'bus', description: 'Map' }] }, s });
  expect(md).toContain('# Aigerim');
  expect(md).toContain('- [**bus**](https://github.com/a/bus): Map');
  expect(md).toContain('`React` `TS`');
});

it('wraps resume html for Word with a utf-8 marker', () => {
  const w = toWordHtml('<h1>Айгерім</h1><p><strong>KBTU</strong><span>2023</span></p>', 'A & B');
  expect(w).toContain('KBTU</strong><span>&nbsp;');
  expect(toWordHtml('<ul class="t-contacts"><li>Almaty</li><li>a@b.kz</li></ul>', 'x')).toContain('<p>Almaty | a@b.kz</p>');
  expect(w).toContain('charset="utf-8"');
  expect(w).toContain('<title>A &amp; B</title>');
});

describe('rateLimit', () => {
  it('blocks after the limit and frees up after the window', () => {
    const allow = rateLimit(2, 1000);
    expect([allow('x', 0), allow('x', 1), allow('x', 2), allow('y', 2)]).toEqual([true, true, false, true]);
    expect(allow('x', 1001)).toBe(true);
  });
});
