import type { Page } from 'playwright-core';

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

async function snapshot(page: Page) {
  return await page.evaluate(() => {
    const { item, past, spent, log, omens, at, attempts, burned } = JSON.parse(sessionStorage.getItem('loot-craft-v1')!);

    return { item, steps: past.length, spent, log, omens, at, attempts, burned };
  });
}

async function reveal(page: Page) {
  await page.addInitScript(() => { Math.random = () => .99; });
  await page.goto(server.resolvedUrls!.local[0] + 'crafting');
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const paste = page.getByRole('dialog', { name: 'Вставить вещь' });

  await paste.getByRole('textbox').fill('Item Class: Foci\nRarity: Rare\nSpell Focus\nVoodoo Focus\n--------\nItem Level: 82\n--------\n+1 to Level of all Spell Skills\n18% increased Critical Spell Damage Bonus');
  await paste.getByRole('button', { name: 'В крафт' }).click();
  const card = page.locator('.emulator article.item');
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();

    data.setData('text/plain', 'Preserved Rib');

    return data;
  });
  await card.dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
  const hidden = card.getByRole('button', { name: /Скрытое свойство: открыть/u });
  await hidden.waitFor();
  const before = await snapshot(page);
  assert.ok(before.steps > 0);
  assert.ok(before.spent['Preserved Rib'] > 0);
  await hidden.click();
  const dialog = page.getByRole('dialog', { name: 'Выбери свойство' });
  await dialog.waitFor();
  assert.equal((await snapshot(page)).steps, before.steps + 1);

  return { card, dialog, before };
}

for (const width of [1728, 390]) {
  for (const listed of [false, true]) {
    test(`Escape cancels only the reveal (${listed ? 'pool' : 'choices'}) at ${width}px`, async () => {
      const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU', reducedMotion: 'reduce' });

      try {
        const { card, dialog, before } = await reveal(page);

        if (listed)
          await dialog.getByRole('button', { name: 'Что может выпасть' }).click();

        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden', timeout: 2000 });
        await card.getByRole('button', { name: /Скрытое свойство: открыть/u }).waitFor();
        assert.deepEqual(await snapshot(page), before);
        await page.keyboard.press('Escape');
        assert.deepEqual(await snapshot(page), before, 'repeat Escape outside the reveal must not undo the bone');
      } finally {
        await page.close();
      }
    });
  }

  test(`one orange undo control below the item really works during reveal at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU', reducedMotion: 'reduce' });

    try {
      const { card, dialog, before } = await reveal(page);
      const undo = page.locator('.emulator button:visible').filter({ hasText: /Шаг назад/u });
      assert.equal(await undo.count(), 1, 'remove duplicate undo buttons');
      const button = await undo.boundingBox();
      const item = await card.boundingBox();
      assert.ok(button && item);
      assert.ok(button.y >= item.y + item.height - 2, 'undo is beneath the item, not in the choice toolbar');
      assert.ok(button.x < item.x + item.width && button.x + button.width > item.x, 'undo aligns with the item');
      const orange = await undo.evaluate(element => {
        const style = getComputedStyle(element);

        return [style.color, style.borderTopColor, style.backgroundColor].some(value => {
          const [red, green, blue] = value.match(/\d+(?:\.\d+)?/gu)?.map(Number) ?? [];

          return red !== undefined && green !== undefined && blue !== undefined && red > 130 && red > green + 15 && green > blue + 12;
        });
      });
      assert.ok(orange, 'the primary undo should have orange emphasis');
      await undo.click({ timeout: 3000 });
      await dialog.waitFor({ state: 'hidden', timeout: 2000 });
      assert.deepEqual(await snapshot(page), before);
    } finally {
      await page.close();
    }
  });
}
