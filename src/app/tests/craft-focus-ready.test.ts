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

for (const width of [390, 1440]) {
  void test('ready +1 focus preset is searchable and lets the player test Seeking at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
    try {
      await page.goto(server.resolvedUrls!.local[0]! + 'crafting');
      const card = page.locator('.emulator article.item');
      await card.waitFor();
      await page.getByRole('button', { name: 'Пресеты', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Выбор пресета' });
      await dialog.getByRole('searchbox').fill('+1');
      const entry = dialog.locator('[data-preset="voodoo-focus-crit"]');
      await entry.click();
      assert.match(await dialog.innerText(), /куплен|найден|покуп|тестов/iu);
      await dialog.getByRole('button', { name: 'Начать рецепт' }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.match(await card.innerText(), /Voodoo Focus/u);
      assert.match(await card.innerText(), /Магический/u);
      assert.match(await card.innerText(), /\+1 to Level of all Spell Skills/u);
      const transfer = await page.evaluateHandle(() => {
        const payload = new DataTransfer();

        payload.setData('text/plain', 'Greater Essence of Seeking');

        return payload;
      });
      await card.dispatchEvent('drop', { dataTransfer: transfer });
      await transfer.dispose();
      assert.match(await card.innerText(), /Редкий/u);
      assert.match(await card.innerText(), /\+1 to Level of all Spell Skills/u);
      assert.match(await card.innerText(), /increased Critical Hit Chance for Spells/u);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.match(await card.innerText(), /Магический/u);
      await page.waitForFunction(() => !document.querySelector('.emulator article.item')?.textContent?.includes('increased Critical Hit Chance for Spells'));
      assert.doesNotMatch(await card.innerText(), /increased Critical Hit Chance for Spells/u);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}
