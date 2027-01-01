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
  void test(`Mirror's persistent frame is already silver-blue as glass shatters (${width}px)`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'no-preference' });
    try {
      await page.addInitScript(() => { Math.random = () => .9; });
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

      await dialog.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
      await dialog.getByRole('button', { name: 'В крафт' }).click();
      const card = page.locator('.emulator article.item');
      const transfer = await page.evaluateHandle(() => {
        const data = new DataTransfer();

        data.setData('text/plain', 'Mirror of Kalandra');

        return data;
      });

      await card.dispatchEvent('drop', { dataTransfer: transfer });
      await transfer.dispose();
      const effect = card.locator('[data-craft-burst="mirrored"]');

      await effect.waitFor({ state: 'attached' });
      const early = await card.evaluate(element => {
        const animations = element.getAnimations({ subtree: true });
        // Inspect the real styles at one COMMON time (including stagger delays),
        // not each animation's normalized percentage separately.

        for (const animation of animations) {
          animation.pause();
          animation.currentTime = 150;
        }

        const frame = element.querySelector('.edge-art');
        const style = getComputedStyle(element);
        const result = { border: style.borderTopColor, opacity: frame ? Number(getComputedStyle(frame).opacity) : 1 };

        for (const animation of animations)
          animation.play();

        return result;
      });

      assert.equal(await card.getAttribute('data-item-state'), 'mirrored');
      assert.equal(await effect.evaluate(element => getComputedStyle(element).pointerEvents), 'none');
      await effect.waitFor({ state: 'detached', timeout: 3500 });
      const final = await card.evaluate(element => getComputedStyle(element).borderTopColor);
      const rgb = early.border.match(/\d+(?:\.\d+)?/gu)?.map(Number) ?? [];

      assert.ok(rgb.length >= 3 && rgb[1]! > rgb[0]! + 40 && rgb[2]! > rgb[0]! + 50, `early frame was not silver-blue: ${early.border}; final ${final}`);
      assert.ok(early.opacity >= .5, `persistent edge ornament barely visible at 150ms (opacity ${early.opacity})`);
      assert.equal(await card.getAttribute('data-item-state'), 'mirrored');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.equal(await effect.count(), 0);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.equal(await card.getAttribute('data-item-state'), null);
      assert.equal(await effect.count(), 0);
    } finally {
      await page.close();
    }
  });
}
