import type { Page } from 'playwright-core';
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

const addLabel = 'Добавить кастомное свойство';
const confirm = 'Добавить тестовое свойство';
const levelText = /\+1 to Level of all Spell Skills/u;
const criticalText = /increased Critical Spell Damage Bonus/u;
const card = (page: Page) => page.locator('.emulator article.item');
const saved = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('loot-craft-v1')!) as CraftSession);

async function paste(page: Page, base: string, cls: string, level = 82, rarity = 'Normal', mods = '') {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

  await dialog.getByRole('textbox').fill('Item Class: ' + cls + '\nRarity: ' + rarity + '\n' + base + '\n--------\nItem Level: ' + level + '\n--------\n' + mods);
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function start(page: Page) {
  await page.goto(server.resolvedUrls!.local[0] + 'crafting');
  await card(page).waitFor();
}

async function openPicker(page: Page, context = false) {
  if (context) {
    await card(page).click({ button: 'right', position: { x: 12, y: 12 } });
    await page.getByRole('menuitem', { name: addLabel, exact: true }).click();
  } else {
    await page.getByRole('button', { name: addLabel, exact: true }).click();
  }

  const dialog = page.getByRole('dialog', { name: addLabel });

  await dialog.waitFor();

  return dialog;
}

async function add(page: Page, name: RegExp, query: string, context = false) {
  const dialog = await openPicker(page, context);
  const input = dialog.getByRole('textbox', { name: 'Поиск свойства' }).or(dialog.getByRole('searchbox', { name: 'Поиск свойства' }));

  await input.fill(query);
  const choice = dialog.getByRole('button', { name }).first();

  await choice.click();
  await dialog.getByRole('button', { name: confirm }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function blocked(page: Page, query: string, name: RegExp) {
  const trigger = page.getByRole('button', { name: addLabel, exact: true });

  if (await trigger.isDisabled() || await trigger.getAttribute('aria-disabled') === 'true')
    return;

  const dialog = await openPicker(page);
  const input = dialog.getByRole('textbox', { name: 'Поиск свойства' }).or(dialog.getByRole('searchbox', { name: 'Поиск свойства' }));

  await input.fill(query);
  const options = dialog.getByRole('button', { name });

  for (const option of await options.all())
    assert.ok(await option.isDisabled() || await option.getAttribute('aria-disabled') === 'true', 'invalid choice must not be actionable');

  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
}

async function applyCurrency(page: Page, name: string) {
  await page.getByRole('searchbox', { name: 'Поиск валюты' }).first().fill(name);
  await page.locator('button[data-peek=' + JSON.stringify(name) + ']:visible').first().click();
  await card(page).click({ position: { x: 15, y: 15 } });
}

for (const width of [390, 1440]) {
  void test('manual +1 focus property is free, respects rarity and supports later real currency at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, hasTouch: width === 390, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    try {
      await start(page);
      await paste(page, 'Sacred Focus', 'Foci');
      const initial = await saved(page);

      assert.equal(initial.item.rarity, 'normal');
      assert.equal(initial.item.mods.length, 0);
      await add(page, levelText, '+1 to Level of all Spell Skills', width === 1440);
      const first = await saved(page);

      assert.equal(first.item.rarity, 'magic');
      assert.equal(first.item.mods.length, 1);
      assert.equal(first.item.mods[0]?.text, '+1 to Level of all Spell Skills');
      assert.equal(first.item.mods[0]?.affix, 'p');
      assert.equal(first.item.mods[0]?.level, 33);
      assert.deepEqual(first.spent, initial.spent, 'manual action is not a real drop/currency roll');
      assert.equal(first.past.length, initial.past.length + 1, 'manual addition is undoable');
      assert.equal(first.held, '');
      assert.match(await card(page).innerText(), levelText);
      await page.reload();
      await card(page).waitFor();
      assert.match(await card(page).innerText(), levelText);
      assert.deepEqual((await saved(page)).item, first.item);
      await blocked(page, '+1 to Level of all Spell Skills', levelText);
      await blocked(page, 'maximum Energy Shield', /to maximum Energy Shield/u);
      assert.deepEqual((await saved(page)).item, first.item);
      await add(page, criticalText, 'Critical Spell Damage Bonus');
      const fullMagic = await saved(page);

      assert.equal(fullMagic.item.rarity, 'magic');
      assert.deepEqual(fullMagic.item.mods.map(mod => mod.affix).sort(), ['p', 's']);
      assert.deepEqual(fullMagic.spent, initial.spent);
      await blocked(page, 'Cast Speed', /increased Cast Speed/u);
      assert.deepEqual((await saved(page)).item, fullMagic.item);
      await applyCurrency(page, 'Greater Essence of Seeking');
      const upgraded = await saved(page);

      assert.equal(upgraded.item.rarity, 'rare');
      assert.equal(upgraded.item.mods.length, 3);
      assert.equal(upgraded.spent['Greater Essence of Seeking'], 1);
      assert.ok(upgraded.item.mods.some(mod => mod.text === '+1 to Level of all Spell Skills'));
      assert.ok(upgraded.item.mods.some(mod => /increased Critical Hit Chance for Spells/u.test(mod.text)));
      // Undo the real craft, then both manual edits, after reload.
      await page.reload();
      await card(page).waitFor();
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.deepEqual((await saved(page)).item, fullMagic.item);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.deepEqual((await saved(page)).item, first.item);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.deepEqual((await saved(page)).item, initial.item);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}

void test('manual picker excludes wrong class, insufficient ilvl and terminal states', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  try {
    await start(page);
    await paste(page, 'Twig Focus', 'Foci', 10);
    await blocked(page, '+1 to Level of all Spell Skills', levelText);
    await paste(page, 'Rusted Cuirass', 'Body Armours');
    await blocked(page, '+1 to Level of all Spell Skills', levelText);

    await paste(page, 'Sacred Focus', 'Foci', 82, 'Rare', '+1 to Level of all Spell Skills\n+80 to maximum Energy Shield\n92% increased Energy Shield\n25% increased Cast Speed\n54% increased Critical Hit Chance for Spells\n30% increased Critical Spell Damage Bonus');
    const full = await saved(page);

    assert.deepEqual(full.item.mods.map(mod => mod.affix).sort(), ['p', 'p', 'p', 's', 's', 's']);
    await blocked(page, 'Lightning Resistance', /to Lightning Resistance/u);
    assert.deepEqual((await saved(page)).item, full.item);

    for (const state of ['Corrupted', 'Mirrored']) {
      await paste(page, 'Sacred Focus', 'Foci', 82, 'Magic', '+1 to Level of all Spell Skills\n--------\n' + state);
      const initial = await saved(page);
      const trigger = page.getByRole('button', { name: addLabel, exact: true });

      assert.ok(await trigger.isDisabled() || await trigger.getAttribute('aria-disabled') === 'true', state + ' item cannot be edited manually');
      assert.match(await trigger.getAttribute('title') ?? '', state === 'Corrupted' ? /оскверн|corrupt/iu : /зеркал|mirror/iu);
      await trigger.click({ force: true });
      assert.equal(await page.getByRole('dialog', { name: addLabel }).isVisible(), false);
      assert.deepEqual((await saved(page)).item, initial.item);
      assert.deepEqual((await saved(page)).spent, initial.spent);
    }
  } finally {
    await page.close();
  }
});

void test('active guided preset blocks manual editor, completed preset allows it without losing goal', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  try {
    await start(page);
    await page.getByRole('button', { name: 'Пресеты', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Выбор пресета' });

    await dialog.getByRole('searchbox').fill('Tasalian Focus');
    await dialog.locator('[data-preset="tasalian-focus-double-crit"]').click();
    await dialog.getByRole('button', { name: 'Начать рецепт' }).click();
    await dialog.waitFor({ state: 'hidden' });
    const trigger = page.getByRole('button', { name: addLabel, exact: true });

    assert.ok(await trigger.isDisabled() || await trigger.getAttribute('aria-disabled') === 'true');
    assert.match(await trigger.getAttribute('title') ?? '', /рецепт|пресет|шаг|guided|recipe/iu);
    await applyCurrency(page, 'Greater Essence of Seeking');
    await page.locator('.ribbon ol.won').waitFor();
    assert.equal(await trigger.isDisabled(), false);
    assert.notEqual(await trigger.getAttribute('aria-disabled'), 'true');
    const before = await saved(page);

    await add(page, /to maximum Energy Shield/u, 'maximum Energy Shield');
    const after = await saved(page);

    assert.equal(after.item.mods.length, before.item.mods.length + 1);
    assert.equal(after.preset, before.preset);
    assert.equal(after.at, before.at);
    assert.deepEqual(after.spent, before.spent);
    await page.locator('.ribbon ol.won').waitFor();
  } finally {
    await page.close();
  }
});

for (const width of [390, 1440]) {
  void test('property picker rows stay put while inspecting and choosing a modifier at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'no-preference' });
    page.setDefaultTimeout(15000);

    try {
      await start(page);
      await paste(page, 'Druidic Focus', 'Foci', 79);
      const dialog = await openPicker(page);
      const row = dialog.getByRole('button', { name: /47[–—-]53.*increased Critical Hit Chance for Spells/iu });
      const list = dialog.locator('.options');
      const settle = () => row.evaluate(async element => {
        const popup = element.closest('dialog')!;
        await document.fonts.ready;
        await Promise.all(popup.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {})));
      });
      const sample = () => row.evaluate(element => {
        const box = element.getBoundingClientRect();
        const listBox = element.parentElement!.getBoundingClientRect();

        return { x: box.x, y: box.y, w: box.width, h: box.height, listY: listBox.y, scroll: element.parentElement!.scrollTop };
      });

      await row.evaluate(element => element.scrollIntoView({ block: 'center' }));
      await settle();
      const rest = await sample();

      assert.ok(await list.evaluate(element => element.scrollHeight > element.clientHeight && element.scrollTop > 0), 'exercises scrolled long list');
      await row.hover();
      await settle();
      const hover = await sample();

      await page.mouse.down();
      await settle();
      const active = await sample();

      await page.mouse.up();
      await settle();
      const selected = await sample();

      assert.equal(await row.getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      assert.ok(await row.evaluate(element => element.matches(':focus-visible') && getComputedStyle(element).outlineStyle !== 'none'), 'keyboard focus stays visible');
      await settle();
      const focus = await sample();

      for (const [state, bounds] of Object.entries({ hover, active, selected, focus })) {
        for (const key of Object.keys(rest) as (keyof typeof rest)[])
          assert.ok(Math.abs(bounds[key] - rest[key]) <= 1, state + '.' + key + ': ' + rest[key] + ' → ' + bounds[key]);
      }
    } finally {
      await page.close();
    }
  });
}
