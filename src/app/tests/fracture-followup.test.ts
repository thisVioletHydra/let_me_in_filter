import type { Locator, Page } from 'playwright-core';
import type { CraftSession } from '#features/crafting/craft-session.ts';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

const sample = 'Item Class: Foci\nRarity: Rare\nSpell Focus\nTasalian Focus\n--------\nSockets: S\nItem Level: 82\n--------\n+1 to Level of all Spell Skills\n+80 to maximum Energy Shield\n25% increased Cast Speed\n54% increased Critical Hit Chance for Spells';
const cardOf = (page: Page) => page.locator('.emulator article.item');
const saved = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('loot-craft-v1')!) as CraftSession);

async function currency(page: Page, name: string) {
  await page.getByRole('searchbox', { name: 'Поиск валюты' }).first().fill(name);

  return page.locator('button[data-peek=' + JSON.stringify(name) + ']:visible').first();
}

async function select(page: Page, name: string) {
  const button = await currency(page, name);

  assert.notEqual(await button.getAttribute('aria-disabled'), 'true');
  await button.click();
  assert.equal((await saved(page)).held, name);
}

async function used(page: Page, name: string, previous: CraftSession) {
  const current = await saved(page);

  assert.equal(current.spent[name], (previous.spent[name] ?? 0) + 1, name + ' must be spent exactly once');
  assert.equal(current.log.at(-1)?.name, name);
  assert.equal(current.past.length, previous.past.length + 1);
  assert.equal(current.held, '', name + ' must leave the cursor');
  assert.notDeepEqual(current.item, previous.item);
}

async function clickAt(page: Page, target: Locator, point?: { x: number, y: number }) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();

  assert.ok(box);
  await page.mouse.click(box.x + (point?.x ?? box.width / 2), box.y + (point?.y ?? box.height / 2));
}

async function paste(page: Page) {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

  await dialog.getByRole('textbox').fill(sample);
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function clickCurrency(page: Page, name: string, target: Locator, point?: { x: number, y: number }) {
  await select(page, name);
  const previous = await saved(page);

  await clickAt(page, target, point);
  await used(page, name, previous);
}

async function load(page: Page) {
  await page.goto(server.resolvedUrls!.local[0] + 'crafting');
  await cardOf(page).waitFor();
  await page.evaluate(() => { Math.random = () => .1; });
}

async function fracture(page: Page) {
  const card = cardOf(page);

  await clickCurrency(page, 'Fracturing Orb', card.locator('.words li').first());
  await card.locator('li.fractured').waitFor();
}

for (const width of [390, 1440]) {
  for (const target of ['result', 'row', 'artwork', 'empty', 'socket']) {
    void test('held currency after fracture: ' + target + ' at ' + width, async () => {
      const page = await browser.newPage({ viewport: { width, height: 940 }, hasTouch: width === 390, reducedMotion: 'no-preference' });

      try {
        await load(page);
        await paste(page);
        const card = cardOf(page);
        const sockets = card.getByRole('group', { name: 'Гнёзда' });

        await sockets.getByRole('button', { name: 'Пустое гнездо' }).waitFor();
        // Use the visible card after the fracture, including its result stripe.
        await fracture(page);
        if (target === 'empty')
          await card.locator('[data-fracture-bolt]').waitFor({ state: 'detached' });

        const locator = target === 'result' ? page.locator('.stage .result:not(.lost)') : target === 'row' ? card.locator('li.fractured') : target === 'artwork' ? card.locator('.art') : target === 'socket' ? sockets.getByRole('button', { name: 'Пустое гнездо' }) : card;
        await clickCurrency(page, 'Vaal Orb', locator, target === 'empty' ? { x: 15, y: 15 } : undefined);
        assert.equal((await saved(page)).item.corrupted, true);
      } finally {
        await page.close();
      }
    });
  }
}

void test('ordinary currency dropped on socket after fracture is spent on the item', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });

  try {
    await load(page);
    await paste(page);
    const card = cardOf(page);
    const socket = card.getByRole('button', { name: 'Пустое гнездо' });
    await fracture(page);
    const before = await saved(page);
    const exalt = await currency(page, 'Exalted Orb');

    await exalt.dragTo(socket);
    await used(page, 'Exalted Orb', before);
    assert.equal((await saved(page)).item.mods.length, before.item.mods.length + 1);
    assert.deepEqual((await saved(page)).item.sockets, before.item.sockets);
  } finally {
    await page.close();
  }
});

void test('legal augment drag after fracture remains targeted to the chosen socket', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });

  try {
    await load(page);
    await paste(page);
    const socket = cardOf(page).getByRole('button', { name: 'Пустое гнездо' });

    await fracture(page);
    const rune = await currency(page, 'Glacial Rune');
    const priorRune = await saved(page);

    await rune.dragTo(socket);
    await used(page, 'Glacial Rune', priorRune);
    assert.deepEqual((await saved(page)).item.sockets, ['Glacial Rune']);
    assert.deepEqual((await saved(page)).item.mods, priorRune.item.mods);
  } finally {
    await page.close();
  }
});

void test('finished Tasalian preset can continue through fracture and Vaal without consuming goal progress', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'no-preference' });

  try {
    await load(page);
    await page.getByRole('button', { name: 'Пресеты', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Выбор пресета' });

    await dialog.getByRole('searchbox').fill('Tasalian Focus');
    await dialog.locator('[data-preset="tasalian-focus-double-crit"]').click();
    await dialog.getByRole('button', { name: 'Начать рецепт' }).click();
    await dialog.waitFor({ state: 'hidden' });
    const card = cardOf(page);

    await clickCurrency(page, 'Greater Essence of Seeking', card, { x: 18, y: 18 });
    assert.equal((await saved(page)).at, 1);
    await page.locator('.ribbon ol.won').waitFor();
    await clickCurrency(page, 'Exalted Orb', card, { x: 18, y: 18 });
    await clickCurrency(page, 'Exalted Orb', card, { x: 18, y: 18 });
    await fracture(page);
    await clickCurrency(page, 'Vaal Orb', page.locator('.stage .result:not(.lost)'));
    const result = await saved(page);

    assert.equal(result.item.corrupted, true);
    assert.equal(result.preset, 'tasalian-focus-double-crit');
    assert.equal(result.at, 1);
  } finally {
    await page.close();
  }
});
