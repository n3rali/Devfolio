// Captures real app screens (http://localhost:3123) for a fictional developer into ./shots.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('shots', { recursive: true });
const B = 'http://localhost:3123';
const LOGIN = 'aigerim-demo';
const avatar = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#00739e"/><text x="48" y="62" font-family="sans-serif" font-size="38" font-weight="700" fill="#fff" text-anchor="middle">АС</text></svg>');
const repo = (name, description, language, stars) => ({ name, description, language, stars, url: `https://github.com/${LOGIN}/${name}` });
const profile = { login: LOGIN, name: 'Айгерім Сапарова', avatarUrl: avatar, bio: '', location: 'Алматы', blog: '', repos: [
  repo('almaty-bus', 'Real-time map of Almaty buses: routes, stops and arrival times', 'TypeScript', 48),
  repo('qazaq-keyboard', 'On-screen Kazakh keyboard component for React', 'TypeScript', 31),
  repo('budget-bot', 'Telegram bot that tracks student expenses and draws monthly charts', 'Python', 17),
  repo('quiz-timer', 'Quiz app with timed questions and a results table', 'JavaScript', 12),
] };
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const mk = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.route('**/api/github*', (r) => r.fulfill({ json: profile }));
  return page;
};
const shot = (page, name, opt = {}) => page.screenshot({ path: `shots/${name}.png`, ...opt });

async function landing() {
  const page = await mk();
  await page.goto(B + '/kk'); await page.evaluate(() => document.fonts.ready);
  const text = `github.com/${LOGIN}`;
  await page.click('#u');
  await page.addStyleTag({ content: '#u{caret-color:transparent}' });
  await shot(page, 'land-00');
  for (let i = 1; i <= text.length; i++) { await page.keyboard.type(text[i - 1]); await shot(page, `land-${String(i).padStart(2, '0')}`); }
  const r = async (s) => page.locator(s).boundingBox();
  return { n: text.length, input: await r('#u'), btn: await r('.start-form button') };
}

async function flow() {
  const page = await mk();
  await page.goto(`${B}/kk/build?u=${LOGIN}`);
  await page.getByText('@' + LOGIN).waitFor();
  const f = (l, v) => page.getByLabel(l, { exact: true }).fill(v);
  await f('Кім болып жұмыс істейсіз немесе істегіңіз келеді', 'Frontend-әзірлеуші');
  await f('Email', 'aigerim@example.com');
  await page.getByRole('textbox', { name: 'Дағдылар' }).fill('React, Next.js, PostgreSQL, Git,');
  await page.getByRole('button', { name: 'Оқу орнын қосу' }).click();
  await f('Оқу орны', 'ҚБТУ'); await f('Мамандығы', 'Ақпараттық жүйелер'); await f('Жылдары', '2023–2027');
  await page.getByRole('button', { name: 'Жұмыс орнын қосу' }).click();
  await f('Компания', 'Dala Tech'); await f('Лауазымы', 'Frontend-тағылымгер'); await f('Кезеңі', '2025 жаз');
  await f('Не істедіңіз', 'Тапсырыс бетін React-ке көшірдім\nИнтерфейс компоненттеріне тест жаздым');
  await page.evaluate(() => document.activeElement.blur());
  await shot(page, 'form', { fullPage: true });
  await page.getByRole('button', { name: 'Портфолио жасау' }).click();
  await page.waitForURL(/result/, { timeout: 60000 });
  await page.locator('.tpl h1').waitFor(); await page.evaluate(() => document.fonts.ready);
  await shot(page, 'minimal', { fullPage: true });
  await page.locator('.template-pick select').selectOption('cards'); await shot(page, 'cards', { fullPage: true });
  await page.getByRole('tab', { name: 'Түйіндеме' }).click(); await page.locator('.sheet').screenshot({ path: 'shots/modern.png' });
  await page.locator('.template-pick select').selectOption('harvard'); await page.waitForTimeout(300);
  await page.locator('.sheet').screenshot({ path: 'shots/harvard.png' });
  await page.getByRole('tab', { name: 'Вакансия' }).click();
  await page.getByLabel('Вакансия мәтіні').fill('Junior Frontend-әзірлеуші іздейміз. Талаптар: React, TypeScript, Next.js, Git, REST API. Docker білу артықшылық. Алматы, гибрид формат.');
  await page.getByRole('button', { name: 'Вакансиямен салыстыру' }).click();
  await page.locator('.job-score').waitFor({ timeout: 60000 });
  await page.locator('.job-result').screenshot({ path: 'shots/job.png' });
  const txt = (s) => page.locator(s).allTextContents();
  return { score: parseInt((await txt('.job-score strong'))[0]), matched: await txt('.chips:not(.chips-missing) li'), missing: await txt('.chips-missing li'), letter: (await txt('.job-letter'))[0] };
}
const [l, r] = await Promise.all([landing(), flow()]);
writeFileSync('shots/meta.json', JSON.stringify({ landing: l, job: r }, null, 1));
console.log(JSON.stringify({ l, r }, null, 1));
await browser.close();
