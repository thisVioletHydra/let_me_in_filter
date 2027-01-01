import type { Page } from 'playwright-core';
import type { CraftSession } from '#features/crafting/craft-session.ts';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { apply, craftData as data } from '#features/crafting/sim/index.ts';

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

const id = 'voodoo-focus-ilvl35-forgemarks';
const omen = 'Omen of Sinistral Exaltation';
const thread = 'Sanguar Thread';
const saved = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('loot-craft-v1')!) as CraftSession);
const card = (page: Page) => page.locator('.emulator article.item');
const rows = (page: Page) => card(page).locator('.words ul > li');

async function select(page: Page, currency: string) {
  await page.getByRole('searchbox', { name: 'Поиск валюты' }).first().fill(currency);
  await page.locator('button[data-peek=' + JSON.stringify(currency) + ']:visible').first().click();
  assert.equal((await saved(page)).held, currency);
}

async function throwOrb(page: Page, currency: string) {
  await select(page, currency);
  await card(page).click({ position: { x: 16, y: 16 } });
}

async function prefixExalt(page: Page, wanted: string) {
  const before = await saved(page);
  let seed: number | undefined;

  // Search actual simulation outcome, rather than fabricating a successful rolled property.
  for (let n = 0; n < 1500; n++) {
    const candidate = (n + .5) / 1500;
    const result = apply(data, before.item, 'Exalted Orb', [omen], () => candidate);

    if (result.ok && result.item.mods.some(mod => mod.text === wanted)) {
      seed = candidate;
      break;
    }
  }

  assert.ok(seed !== undefined, 'legal wanted prefix must have nonzero spawn weight');
  await page.evaluate(value => { Math.random = () => value; }, seed);
  const button = page.getByRole('button', { name: omen, exact: true });

  if (await button.getAttribute('aria-pressed') !== 'true')
    await button.click();

  await throwOrb(page, 'Exalted Orb');
  assert.ok((await saved(page)).item.mods.some(mod => mod.text === wanted));
}

void test('ilvl 35 Voodoo guided preset reaches four fractured upgrades through actual currency and row clicks', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    await card(page).waitFor();
    await page.getByRole('button', { name: 'Пресеты', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Выбор пресета' });

    await dialog.getByRole('searchbox').fill('Voodoo Focus');
    await dialog.locator('[data-preset=' + JSON.stringify(id) + ']').click();
    await dialog.getByRole('button', { name: 'Начать рецепт' }).click();
    await dialog.waitFor({ state: 'hidden' });
    const initial = await saved(page);

    assert.equal(initial.preset, id);
    assert.equal(initial.item.base.name, 'Voodoo Focus');
    assert.equal(initial.item.level, 35);
    assert.equal(initial.item.rarity, 'magic');
    assert.deepEqual(initial.item.mods.map(mod => mod.text).sort(), ['(20-24)% increased Critical Spell Damage Bonus', '+1 to Level of all Spell Skills']);
    assert.equal(initial.at, 0);
    assert.equal(await page.locator('.ribbon ol.lost').count(), 0, 'legal targeted guided recipe must not falsely brick');
    await throwOrb(page, 'Greater Essence of Seeking');
    assert.equal((await saved(page)).item.rarity, 'rare');
    await prefixExalt(page, '(43-55)% increased Energy Shield');
    await prefixExalt(page, '(16-17)% more Spell Damage');
    assert.equal((await saved(page)).item.mods.length, 5);
    assert.equal((await saved(page)).at, 3);

    // The first target is explicitly ES. An attempted wrong row must not spend/advance.
    await select(page, thread);
    const beforeWrong = await saved(page);

    await rows(page).filter({ hasText: /\+1 to Level of all Spell Skills/u }).click();
    assert.equal((await saved(page)).at, beforeWrong.at);
    assert.deepEqual((await saved(page)).spent, beforeWrong.spent);
    const targets = [
      /increased Energy Shield/u,
      /more Spell Damage/u,
      /increased Critical Hit Chance for Spells/u,
      /increased Critical Spell Damage Bonus/u,
    ];

    for (const [index, target] of targets.entries()) {
      if ((await saved(page)).held !== thread)
        await select(page, thread);

      await rows(page).filter({ hasText: target }).click();
      const current = await saved(page);

      assert.equal(current.at, 4 + index);
      assert.equal(current.spent[thread], 1 + index);
      assert.equal(current.item.mods.filter(mod => mod.fractured).length, 0);
      assert.equal(await page.locator('.ribbon ol.lost').count(), 0, 'pending marks cannot falsely brick the guided craft');
    }

    // Pending forge state must survive reload prior to the one bench operation.
    await page.reload();
    await card(page).waitFor();
    assert.equal((await saved(page)).at, 7);
    await card(page).getByRole('button', { name: 'Перековать у кузнеца' }).click();
    const result = await saved(page);

    assert.equal(result.at, 8);
    assert.equal(result.item.mods.length, 5);
    assert.equal(result.spent[thread], 4);
    assert.equal(result.item.mods.filter(mod => mod.fractured).length, 4);
    assert.ok(result.item.mods.some(mod => mod.text === '+1 to Level of all Spell Skills' && !mod.fractured));
    const expected = ['(56-67)% increased Energy Shield', '(18-19)% more Spell Damage', '(54-59)% increased Critical Hit Chance for Spells', '(25-29)% increased Critical Spell Damage Bonus'];

    for (const text of expected)
      assert.ok(result.item.mods.some(mod => mod.text === text && mod.fractured), text);

    assert.equal(await page.locator('.ribbon ol.lost').count(), 0);
  } finally {
    await page.close();
  }
});
