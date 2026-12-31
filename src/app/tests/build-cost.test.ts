import type { Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import process from 'node:process';
import nodeTest from 'node:test';
import zlib from 'node:zlib';

// Black-box acceptance: only browser controls and the public PoB2 XML/export format.
// No production helper imports, live prices, real account data or third-party API calls.
const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const data = JSON.parse(await fsPromises.readFile(new URL('../../shared/data/uniques.json', import.meta.url), 'utf8')) as {
  league: string,
  fetchedAt: string,
  items: { name: string, base: string, price: number, variant: string }[],
};
const ring = 'Bursting Decay';
const rare = 'Fixture Gale Claw';
const unused = 'Astramentis';
const oldSetOnly = 'The Taming';
const league = data.league.toLowerCase().replaceAll(/[^a-z0-9]/gu, '');
const profile = (slug = league) => `https://poe.ninja/poe2/profile/Fixture-1234/${slug}/character/TestHero`;
const builds = `https://poe.ninja/poe2/builds/${league}/character/Fixture-1234/TestHero`;
const item = (id: number, type: string, name: string, base: string) => `<Item id="${id}">
Rarity: ${type}
${name}
${base}
Item Level: 80
Implicits: 0
</Item>`;
const slot = (name: string, id: number) => `<Slot name="${name}" itemId="${id}" itemPbURL=""/>`;
const scenario = (activeItems: string) => `<?xml version="1.0" encoding="UTF-8"?>
<PathOfBuilding2><Build className="Witch" level="80" targetVersion="0_1"/>
<Items activeItemSet="2" useSecondWeaponSet="false">
${item(1, 'UNIQUE', ring, 'Unset Ring')}${item(2, 'UNIQUE', ring, 'Unset Ring')}
${item(3, 'RARE', rare, 'Leather Mitts')}${item(4, 'UNIQUE', unused, 'Stellar Amulet')}
${item(5, 'UNIQUE', oldSetOnly, 'Prismatic Ring')}
<ItemSet id="1" title="Leveling">${slot('Ring 1', 5)}</ItemSet>
<ItemSet id="2" title="Equipped">${activeItems}</ItemSet></Items></PathOfBuilding2>`;
const mixed = scenario(slot('Ring 1', 1) + slot('Ring 2', 2) + slot('Gloves', 3));
const amount = data.items.find(entry => entry.name === ring && entry.base === 'Unset Ring' && !entry.variant)?.price;
const partial = /частич|без цен|нет (?:котиров|цен)|не (?:оцен|учтен|учтён)|неизвестн|вручную|оценен[оы]?\s*:?\s*2\s*(?:из|\/)\s*3/iu;
const problem = /неверн|некоррект|не удалось|ошиб|не поддерж|не найден|пуст|нет предмет|нет экип|не выбран|друг[а-я]* лиг|не совпад|не соответств|нуж[а-я]* (?:https?[- ]?)?ссылк|проверьте|не похож|не чита|не разобра|только ссылк/iu;
const toolsName = /стоимость билда|build cost/iu;
const clicked = /оценить|рассчитать|estimate|calculate/iu;
const root = () => server.resolvedUrls!.local[0];
const cost = (page: Page) => page.locator('main').filter({ has: page.getByRole('heading', { name: toolsName }) });
const linkInput = (page: Page) => cost(page)
  .getByRole('textbox', { name: /ссылк|link|url/iu })
  .or(cost(page).locator('input[type="url"]:visible, input[placeholder*="poe.ninja" i]:visible'))
  .first();
const imported = (page: Page) => cost(page).locator('textarea:visible').first();
const submit = (page: Page) => cost(page).getByRole('button', { name: clicked }).last();

nodeTest.before(async () => { await server.listen(); });
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

async function offline(width: number, action: (page: Page) => Promise<void>): Promise<void> {
  const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });
  const apiCalls: string[] = [];
  const origin = new URL(root()).origin;
  await context.route(/^https?:/u, async route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) {
      await route.continue();
    } else {
      if (url.hostname === 'poe.ninja' || url.hostname.endsWith('.poe.ninja'))
        apiCalls.push(url.pathname);

      await route.abort();
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  try {
    await action(page);
    assert.deepEqual(apiCalls, [], 'pasting a link or importing local data must not fetch a poe.ninja profile/API');
  } finally {
    await context.close();
  }
}

async function openCost(page: Page, url = 'build-cost'): Promise<void> {
  await page.goto(root() + url, { waitUntil: 'domcontentloaded' });
  await page.locator('main.catalog').waitFor({ timeout: 45000 });
  await page.getByRole('heading', { name: toolsName }).first().waitFor();
}

async function enter(page: Page, url: string, exported: string): Promise<void> {
  await linkInput(page).fill(url);
  await imported(page).fill(exported);
  await submit(page).click();
}

async function noOverflow(page: Page): Promise<void> {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'the mobile document must not pan horizontally');
}

nodeTest('the real mobile menu opens the build calculator, closes and supports refresh/back', () => offline(390, async page => {
  await page.goto(root(), { waitUntil: 'domcontentloaded' });
  await page.locator('main.catalog').waitFor({ timeout: 45000 });
  const sections = page.getByRole('button', { name: 'Разделы', exact: true });
  await sections.click();
  const drawer = page.getByRole('dialog', { name: 'Разделы' });
  await drawer.getByRole('button', { name: toolsName }).or(drawer.getByRole('link', { name: toolsName })).click();
  await page.waitForURL(/\/build-cost\/?$/u);
  await drawer.waitFor({ state: 'hidden' });
  await linkInput(page).waitFor();
  await noOverflow(page);
  await page.reload();
  await linkInput(page).waitFor();
  await page.goBack();
  await sections.click();
  await drawer.getByRole('button', { name: 'Уникальные', exact: true }).click();
  await page.getByRole('heading', { name: /уникальн/iu }).first().waitFor();
}));

nodeTest('desktop and English route expose the same estimator and editable controls', () => offline(1440, async page => {
  await openCost(page, 'en/build-cost');
  await page.getByRole('heading', { name: /build cost/iu }).first().waitFor();
  await page.locator('nav').getByRole('button', { name: /build cost/iu }).or(page.locator('nav').getByRole('link', { name: /build cost/iu })).first().waitFor();
  assert.ok(await linkInput(page).isEditable());
  assert.ok(await imported(page).isEditable());
}));

for (const format of ['xml', 'code'] as const) {
  nodeTest(`local ${format}: active gear, quantities, partial subtotal and source (no API)`, () => offline(390, async page => {
    await openCost(page);
    assert.ok(amount !== undefined && amount > 0, 'fixture ring must have a real positive quote in the shipped snapshot');
    const value = format === 'xml' ? mixed : zlib.deflateSync(mixed).toString('base64url');
    await enter(page, format === 'xml' ? profile() : builds, value);
    const area = cost(page);
    await area.getByText(ring, { exact: false }).first().waitFor();
    const text = await area.innerText();
    assert.ok(text.includes(rare), 'unknown equipped rare stays on the shopping list');
    assert.ok(!text.includes(unused), 'unassigned inventory is not a purchase');
    assert.ok(!text.includes(oldSetOnly), 'inactive item set is not a purchase');
    assert.match(text, partial, 'unknown is explicitly excluded from the subtotal');
    assert.ok(text.includes(data.league), 'identify the pricing league');
    // Two copies of the same ring. Test the total separately from their unit price.
    const wanted = (amount * 2).toFixed(2).replace(/\.?0+$/u, '').replace('.', '[.,]');
    const price = new RegExp(`(?:^|[^\\d.,])${wanted}(?:[.,]0+)?(?![\\d.,])`, 'u');
    assert.match(text, price, `subtotal for two equipped rings is ${amount * 2} divine`);
    const unit = /\bdiv(?:ine)?\b|диван|дивайн|божествен/iu.test(text) || await area.locator('img[alt*="divine" i], [title*="Divine Orb" i]').count() > 0;
    assert.ok(unit, 'a price has a currency');
    await noOverflow(page);
  }));
}

nodeTest('malformed export and unsupported URL have a visible or native validation state', () => offline(390, async page => {
  await openCost(page);
  await linkInput(page).fill('https://example.org/not-a-build');
  await imported(page).fill(mixed);
  const button = submit(page);
  if (await button.isEnabled())
    await button.click();

  const nativeInvalid = await linkInput(page).evaluate(element => element instanceof HTMLInputElement && !element.checkValidity());
  if (nativeInvalid === null || nativeInvalid === undefined) {
    const feedback = cost(page).getByRole('alert').filter({ hasText: /\S/u })
      .or(cost(page).getByText(problem))
      .or(cost(page).locator('[aria-invalid="true"]:visible'));
    await feedback.first().waitFor();
  }

  assert.equal(await cost(page).getByText(ring, { exact: true }).count(), 0);
  await enter(page, profile(), 'this is not a PoB2 export');
  await cost(page).getByRole('alert').filter({ hasText: /\S/u }).or(cost(page).getByText(problem)).first().waitFor();
  assert.equal(await cost(page).getByText(ring, { exact: true }).count(), 0);
}));

nodeTest('a different league cannot receive the current league market subtotal', () => offline(390, async page => {
  await openCost(page);
  await linkInput(page).fill(profile('standard'));
  await imported(page).fill(mixed);
  if (await submit(page).isEnabled()) {
    await submit(page).click();
    await cost(page).getByText(/лиг|league/iu).first().waitFor();
    const t = await cost(page).innerText();
    assert.ok(/(?:не|друг|только|нет|без|different|only|unavailable)/iu.test(t));
    assert.ok(amount !== undefined);
    const knownTotal = (amount * 2).toFixed(2).replace(/\.?0+$/u, '').replace('.', '[.,]');
    assert.doesNotMatch(t, new RegExp(`(?:итого|сумм[ауы]|известн[а-я ]*итог)\\s*[:≈]?\\s*${knownTotal}(?:[.,]0+)?\\s*(?:div|див|$)`, 'imu'));
  }
}));

nodeTest('an empty active set never silently substitutes inventory or the old set', () => offline(390, async page => {
  await openCost(page);
  await enter(page, profile(), scenario(slot('Ring 1', 0)));
  await cost(page).getByText(/нет (?:предмет|экип|слот)|не найд|пуст|не экип|не выб|без (?:вещ|предмет)|не содержит|ничего не|ноль|0 (?:предмет|позиц)/iu).first().waitFor();
  const t = await cost(page).innerText();

  for (const name of [ring, rare, oldSetOnly, unused])
    assert.ok(!t.includes(name), `must not value unequipped ${name}`);
}));

nodeTest('known extended costs sort first, manual values re-sort and the import is compact', () => offline(390, async page => {
  await openCost(page);
  const cheap = data.items.find(entry => entry.name === unused && entry.base === 'Stellar Amulet' && !entry.variant)?.price;
  assert.ok(cheap !== undefined && amount !== undefined && cheap < amount * 2);
  await enter(page, profile(), scenario(slot('Amulet', 4) + slot('Ring 1', 1) + slot('Ring 2', 2) + slot('Gloves', 3)));
  const area = cost(page);
  const list = area.locator('.shopping > li');
  await list.first().waitFor();
  assert.ok(await imported(page).count() === 0);
  assert.ok((await list.nth(0).innerText()).includes(ring));
  assert.ok((await list.nth(1).innerText()).includes(unused));
  assert.equal(await list.nth(2).getAttribute('data-priced'), 'false');
  assert.ok((await area.locator('.cost-drivers li').first().innerText()).includes(ring));
  const manual = area.getByRole('spinbutton', { name: new RegExp(rare,'u') });
  const price = amount * 3 + cheap;
  await manual.fill(String(price));
  await manual.press('Enter');
  assert.ok((await list.first().innerText()).includes(rare));
  assert.equal(await list.first().getAttribute('data-priced'), 'true');
  assert.ok((await area.locator('.cost-drivers li').first().innerText()).includes(rare));
  const expected = (price + amount * 2 + cheap).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
  assert.ok((await area.locator('.summary .total').innerText()).includes(expected));
  await manual.fill('0');
  await manual.press('Enter');
  assert.equal(await list.last().getAttribute('data-priced'), 'false');
  assert.ok((await list.last().innerText()).includes(rare));
  await manual.fill('');
  await manual.press('Enter');
  await area.getByRole('button', { name: 'Другой билд' }).click();
  await imported(page).waitFor();
  assert.ok((await imported(page).inputValue()).includes(rare));
  await area.getByRole('button', { name: 'Скрыть импорт' }).click();
  assert.equal(await imported(page).count(), 0);
  await noOverflow(page);
}));
