import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => {
  await server.listen();
});
test.after(async () => {
  await browser.close();
  await server.close();
});

for (const width of [1440, 390]) {
  test(`preset picker searches without starting, explicitly starts and preserves an active recipe at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width === 390 });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      const card = page.locator('.emulator .item');
      await card.waitFor();
      await page.waitForFunction(() => {
        const boot = document.getElementById('boot');

        return boot === null || getComputedStyle(boot).opacity === '0';
      });
      await page.evaluate(() => document.fonts.ready);
      const trigger = page.getByRole('button', { name: 'Пресеты', exact: true });
      const dialog = page.getByRole('dialog', { name: 'Выбор пресета' });
      const open = async () => {
        await trigger.click();
        await dialog.waitFor();
      };
      const before = await card.boundingBox();
      await open();
      assert.deepEqual(await card.boundingBox(), before);
      await dialog.getByRole('searchbox').fill('Ruby Ring');
      const tiles = dialog.locator('[data-preset]');
      await dialog.locator('[data-preset="ring-start"]').waitFor();
      assert.ok(await tiles.count() >= 1);
      await dialog.locator('[data-preset="ring-start"]').click();
      assert.match(await card.innerText(), /Breach Ring/u);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.deepEqual(await card.boundingBox(), before);
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');

      await open();
      await dialog.getByRole('button', { name: /^Кольца/u }).click();
      assert.ok(await tiles.count() >= 1);
      await dialog.getByRole('searchbox').fill('Breach Ring 40%');
      await dialog.locator('[data-preset="ring-40"]').click();
      await dialog.getByRole('button', { name: 'Начать рецепт' }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await trigger.getAttribute('aria-pressed'), 'true');
      assert.match(await card.innerText(), /Breach Ring/u);

      // The active preset resumes without clearing its progress.
      const currency = page.locator('.emulator button[data-peek="Neural Catalyst"]').first();
      await currency.click();
      await card.click({ position: { x: 20, y: 20 } });
      await page.getByRole('button', { name: 'История 1' }).waitFor();
      const item = await card.innerText();
      await open();
      await dialog.getByRole('button', { name: 'Вернуться к рецепту' }).click();
      assert.equal(await card.innerText(), item);
      assert.ok(await page.getByRole('button', { name: 'История 1' }).isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}
