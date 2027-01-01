import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { emotions, passives } from '#features/anoints/anoints.ts';
import { jewelRegex } from '#features/jewels/jewel-regex.ts';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

test('anoint start actions explain three emotions, update real result and focus property search on mobile', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'anoints');
    const start = page.getByRole('button', { name: 'Выбери 3 эмоции → получишь свойство' });
    const searchAction = page.getByRole('button', { name: 'Найти по свойству' });
    await start.waitFor();
    assert.ok(await start.isVisible() && await searchAction.isVisible());
    await start.click();
    const recipe = passives[0]!;
    const first = emotions[recipe.mix[0]]!;
    await page.locator('.emotions').getByRole('button', { name: first.name, exact: true }).click();
    const progress = page.locator('.mix-progress');
    assert.match(await progress.innerText(), /1\/3/u);
    assert.ok((await progress.innerText()).includes(first.name));

    for (const index of recipe.mix.slice(1))
      await page.locator('.emotions').getByRole('button', { name: emotions[index]!.name, exact: true }).click();

    assert.match(await progress.innerText(), /3\/3/u);
    assert.ok((await page.locator('.result').innerText()).includes(recipe.name));
    await searchAction.click();
    const search = page.getByRole('searchbox', { name: 'Поиск смазки' });
    assert.ok(await search.evaluate(node => node === document.activeElement));
    await search.fill(recipe.name);
    await page.locator('.list .mix').first().click();
    assert.match(await progress.innerText(), /3\/3/u);
    assert.ok((await page.locator('.result').innerText()).includes(recipe.name));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally {
    await context.close();
  }
});

test('English anoint interface provides both start actions and translated selection progress', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'en/anoints');
    await page.getByRole('button', { name: 'Choose 3 emotions → get a passive' }).waitFor();
    await page.getByRole('button', { name: 'Find by passive' }).click();
    assert.equal(await page.locator('.search input').evaluate(node => node === document.activeElement), true);
    assert.match(await page.locator('.mix-progress').innerText(), /Selected 0\/3/u);
  } finally {
    await context.close();
  }
});

test('diamond jewel clipboard copies exactly the selected game language, not before pressing copy', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'diamond-jewels');
    await page.getByRole('heading', { name: 'Алмазные самоцветы' }).waitFor();
    assert.ok(await page.getByText('Найди подходящий самоцвет в тайнике').isVisible());
    const group = page.getByRole('group', { name: 'Язык игрового клиента' });
    const copy = page.getByRole('button', { name: 'Скопировать регулярку' });
    assert.equal(await group.getByRole('button', { name: 'RU', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => navigator.clipboard.writeText('fixture'));

    for (const language of ['EN', 'RU'] as const) {
      await group.getByRole('button', { name: language, exact: true }).click();
      const previous = await page.evaluate(() => navigator.clipboard.readText());
      assert.equal(previous, language === 'EN' ? 'fixture' : jewelRegex('EN', 'combinations'));
      await copy.click();
      await page.locator('.copy-feedback').getByText('Скопировано').waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), jewelRegex(language, 'combinations'));
    }

    const modes = page.getByRole('group', { name: 'Что ищем' });
    assert.equal(await modes.getByRole('button', { name: 'Сочетания' }).getAttribute('aria-pressed'), 'true');

    for (const [label, preset] of [['Прайс-чек', 'price-check'], ['Скорость + урон', 'pair'], ['Приспешники', 'minion']] as const) {
      const before = await page.evaluate(() => navigator.clipboard.readText());
      await modes.getByRole('button', { name: label }).click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), before);
      await copy.click();
      await page.locator('.copy-feedback').getByText('Скопировано').waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), jewelRegex('RU', preset));
    }

    const href = await page.locator('.earn').getByRole('link', { name: 'Редкие на трейде' }).getAttribute('href');
    const trade = JSON.parse(new URL(href!).searchParams.get('q')!);
    assert.equal(trade.sort.price, 'asc');
    assert.equal(trade.query.filters.trade_filters.filters.price, undefined);
    assert.equal(await copy.count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally {
    await context.close();
  }
});

test('English jewel page starts with EN and a single labelled copy action', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'en/diamond-jewels');
    await page.getByRole('heading', { name: 'Diamond Jewels' }).waitFor();
    assert.equal(await page.getByRole('group', { name: 'Game client language' }).getByRole('button', { name: 'EN', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('button', { name: 'Copy regex' }).count(), 1);
    assert.ok(await page.getByText('Find a suitable jewel in your stash').isVisible());
  } finally {
    await context.close();
  }
});

test('diamond jewel menu uses the real item icon inside crafting and preserves its existing route', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'diamond-jewels');
    const menu = page.locator('.shelf:visible');
    const entry = menu.getByRole('button', { name: 'Алмазные самоцветы', exact: true });
    await entry.waitFor();
    assert.equal(await entry.getAttribute('aria-pressed'), 'true');
    assert.equal(await entry.evaluate(node => {
      let previous = node.previousElementSibling;
      while (previous && previous.tagName !== 'H3')
        previous = previous.previousElementSibling;

      return previous?.textContent?.trim();
    }), 'Крафт');
    const icon = entry.locator('img');
    await icon.evaluate(node => (node as HTMLImageElement).decode());
    assert.match(await icon.getAttribute('src') ?? '', /jewels\/Diamond\.webp$/u);
    await menu.getByRole('button', { name: 'Мастерская' }).click();
    await entry.click();
    await page.waitForURL('**/diamond-jewels');
    await page.getByRole('heading', { name: 'Алмазные самоцветы' }).waitFor();
  } finally {
    await context.close();
  }
});

test('jewel language and colour survive leaving, reload and interface-language change while an explicit route still wins', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const origin = server.resolvedUrls!.local[0]!;
    await page.goto(origin + 'diamond-jewels');
    const jewelPage = page.locator('.jewels');
    await jewelPage.getByRole('heading', { name: 'Алмазные самоцветы' }).waitFor();
    const languages = jewelPage.getByRole('group', { name: 'Язык игрового клиента' });
    assert.equal(await page.evaluate(() => localStorage.getItem('loot.game-language')), null);
    await languages.getByRole('button', { name: 'EN', exact: true }).click();
    await jewelPage.locator('.segment').getByRole('button', { name: 'Sapphire', exact: true }).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('loot.game-language')), 'EN');
    assert.equal(await page.evaluate(() => localStorage.getItem('loot.jewel-color')), 'sapphire');
    await page.locator('nav.shelf').getByRole('button', { name: 'Уникальные', exact: true }).click();
    await jewelPage.waitFor({ state: 'hidden' });
    await page.locator('nav.shelf').getByRole('button', { name: 'Алмазные самоцветы', exact: true }).click();
    await jewelPage.waitFor();
    assert.equal(await languages.getByRole('button', { name: 'EN', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await jewelPage.locator('.segment').getByRole('button', { name: 'Sapphire', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.reload();
    await jewelPage.waitFor();
    assert.equal(await languages.getByRole('button', { name: 'EN', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await jewelPage.locator('.segment').getByRole('button', { name: 'Sapphire', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.goto(origin + 'en/diamond-jewels/emerald');
    await jewelPage.getByRole('heading', { name: 'Diamond Jewels' }).waitFor();
    assert.equal(await jewelPage.locator('.segment').getByRole('button', { name: 'Emerald', exact: true }).getAttribute('aria-pressed'), 'true');
    const englishLanguages = jewelPage.getByRole('group', { name: 'Game client language' });
    await englishLanguages.getByRole('button', { name: 'RU', exact: true }).click();
    await page.reload();
    await jewelPage.waitFor();
    assert.equal(await englishLanguages.getByRole('button', { name: 'RU', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => localStorage.setItem('loot.game-language', 'invalid'));
    await page.goto(origin + 'en/diamond-jewels');
    await jewelPage.waitFor();
    assert.equal(await englishLanguages.getByRole('button', { name: 'EN', exact: true }).getAttribute('aria-pressed'), 'true');
  } finally {
    await context.close();
  }
});

test('dated jewel market examples follow the selected base without fetching a third-party market', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const requests: string[] = [];
    page.on('request', request => {
      if (new URL(request.url()).hostname === 'poe2fun.com')
        requests.push(request.url());
    });
    await page.goto(server.resolvedUrls!.local[0]! + 'diamond-jewels');
    const market = page.locator('.jewel-market');

    for (const [base, example, price, count] of [['Sapphire', 'Loath Drop', '3 Div', '29'], ['Emerald', 'Spirit Pause', '5 Div', '22'], ['Ruby', 'Spirit Wound', '1 Div', '5'], ['Diamond', 'Soul Bliss', '1 Div', '8']] as const) {
      await page.locator('.segment').getByRole('button', { name: base, exact: true }).click();
      await market.getByRole('heading', { name: 'Срез рынка · ' + base }).waitFor();
      const card = market.locator('article').filter({ hasText: example });
      assert.ok(await card.isVisible());
      assert.ok((await card.innerText()).includes(price));
      assert.ok((await market.locator('.market-coverage').innerText()).includes(count));
      const source = await market.getByRole('link', { name: 'POE2FUN ↗' }).getAttribute('href');
      assert.equal(new URL(source!).searchParams.get('base'), base);
    }

    assert.match(await market.innerText(), /2027-01-01.*Conquerors of Wraeclast/u);
    assert.match(await market.innerText(), /не подтверждённые продажи/u);
    assert.equal(requests.length, 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally {
    await context.close();
  }
});
