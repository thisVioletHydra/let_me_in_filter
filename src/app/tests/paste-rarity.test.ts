import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';
import fsPromises from 'node:fs/promises';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

const sample = "Mage's Sacred Focus\n\nFocus\n\nEnergy Shield: 81\n\n---\n\nItem Level: 80\n\nRequires: Level 75, 107 Int\n\n---\n\n+1 to Level of all Spell Skills\n\n---\n\n~b/o 1 divine";

for (const width of [390, 1440]) {
  void test('trade magic focus is blue and supports the intended essence in the workshop at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'reduce' });

    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

      await dialog.getByRole('textbox').fill(sample);
      await dialog.getByRole('button', { name: 'В крафт' }).click();
      await dialog.waitFor({ state: 'hidden' });
      const card = page.locator('.emulator article.item');

      assert.ok(await card.evaluate(element => element.classList.contains('magic')), 'imported trade magic must have the blue card');
      assert.match(await card.innerText(), /Sacred Focus/u);
      assert.match(await card.innerText(), /\+1 to Level of all Spell Skills/u);
      assert.match(await card.innerText(), /Магический/u);
      const name = 'Greater Essence of Seeking';

      await page.getByRole('searchbox', { name: 'Поиск валюты' }).first().fill(name);
      const essence = page.locator('button[data-peek=' + JSON.stringify(name) + ']:visible').first();

      assert.notEqual(await essence.getAttribute('aria-disabled'), 'true');
      await essence.click();
      await card.click({ position: { x: 16, y: 16 } });
      assert.ok(await card.evaluate(element => element.classList.contains('rare')));
      assert.match(await card.innerText(), /\+1 to Level of all Spell Skills/u);
      assert.match(await card.innerText(), /increased Critical Hit Chance for Spells/u);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.ok(await card.evaluate(element => element.classList.contains('magic')));
      assert.match(await card.innerText(), /\+1 to Level of all Spell Skills/u);
    } finally {
      await page.close();
    }
  });
}

for (const fixture of ['druidic-focus-trade.txt', 'druidic-focus-ru.txt']) {
  void test('Druidic Focus clipboard produces a blue usable card: ' + fixture, async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
    const trade = await fsPromises.readFile(new URL('../../features/crafting/tests/fixtures/' + fixture, import.meta.url), 'utf8');

    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

      await dialog.getByRole('textbox').fill(trade);
      await dialog.getByRole('button', { name: 'В крафт' }).click();
      await dialog.waitFor({ state: 'hidden' });
      const card = page.locator('.emulator article.item');

      assert.ok(await card.evaluate(element => element.classList.contains('magic')), 'magic blue, not rare yellow');
      assert.match(await card.innerText(), /Druidic Focus/u);
      assert.match(await card.innerText(), /\+1 to Level of all Spell Skills/u);
      assert.match(await card.innerText(), /57% increased Critical Hit Chance for Spells/u);
      await page.getByRole('searchbox', { name: 'Поиск валюты' }).first().fill('Regal Orb');
      await page.locator('button[data-peek="Regal Orb"]:visible').first().click();
      await card.click({ position: { x: 16, y: 16 } });
      assert.ok(await card.evaluate(element => element.classList.contains('rare')));
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.ok(await card.evaluate(element => element.classList.contains('magic')));
    } finally {
      await page.close();
    }
  });
}

const galeBarrier = `Gale BarrierVoodoo Focus
Focus
Energy Shield: 34
Item Level: 33
Requires: Level 52, 48 Int
15% more Spell Damage
49% increased Critical Hit Chance for Spells
18% increased Critical Spell Damage Bonus
+1 to Level of all Spell Skills
8% increased Curse Magnitudes
Gain 10% of Elemental Damage as Extra Cold Damage
30% increased Cast Speed
~b/o 38 divine`;

for (const width of [390, 1440]) {
  void test('Gale Barrier imports all seven observed properties at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'reduce' });

    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

      await dialog.getByRole('textbox').fill(galeBarrier);
      assert.doesNotMatch(await dialog.innerText(), /Не распознано/u);
      assert.match(await dialog.innerText(), /префиксов 3, суффиксов 3/u);
      await dialog.getByRole('button', { name: 'В крафт' }).click();
      await dialog.waitFor({ state: 'hidden' });
      const card = page.locator('.emulator article.item');

      assert.ok(await card.evaluate(element => element.classList.contains('rare')));
      const shown = await card.innerText();

      for (const property of galeBarrier.split('\n').slice(5, 12))
        assert.ok(shown.includes(property), `missing: ${property}`);
    } finally {
      await page.close();
    }
  });
}
