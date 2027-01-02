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

for (const width of [1728, 1440, 390]) {
  void test(`craft toolbar gives import a primary position without overlapping at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU', reducedMotion: 'reduce' });
    page.setDefaultTimeout(30000);
    try {
      await page.goto(server.resolvedUrls!.local[0]! + 'crafting', { waitUntil: 'domcontentloaded' });
      const workshop = page.locator('.emulator');
      const header = workshop.locator('header').first();
      const paste = header.getByRole('button', { name: 'Вставить вещь' });
      await paste.click();
      const picker = page.getByRole('dialog', { name: 'Вставить вещь' });
      await picker.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
      await picker.getByRole('button', { name: 'В крафт' }).click();
      await picker.waitFor({ state: 'hidden' });
      const free = header.getByRole('button', { name: /Свободный крафт/ });
      const presets = header.getByRole('button', { name: /Пресеты/ });
      const exceptional = header.getByRole('button', { name: /Exceptional/ });
      const quality = header.getByRole('button', { name: /Макс\. качество/ });
      const version = header.getByRole('link', { name: /База крафта/ });
      const back = header.getByRole('button', { name: 'Все предметы' });
      const controls = [free, presets, paste, exceptional, quality, version, back];

      for (const control of controls)
        await control.waitFor({ state: 'visible' });

      const locations = await Promise.all(controls.map(async control => {
        const box = await control.boundingBox();

        assert.ok(box);

        return box;
      }));

      for (const [item, a] of locations.entries()) {
        assert.ok(a.x >= -1 && a.x + a.width <= width + 1, 'control must lie inside viewport');

        for (const b of locations.slice(item + 1)) {
          const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

          assert.ok(overlapX <= 1 || overlapY <= 1, 'toolbar controls overlap');
        }
      }

      const [freeBox, presetsBox, pasteBox, exceptionalBox, qualityBox] = locations;
      assert.ok(freeBox && presetsBox && pasteBox && exceptionalBox && qualityBox);
      if (width > 390) {
        const card = await workshop.locator('article.item').boundingBox();

        assert.ok(card);
        const center = pasteBox.x + pasteBox.width / 2;

        assert.ok(center >= card.x && center <= card.x + card.width, 'import belongs above the item-card column');
        assert.ok(freeBox.x < pasteBox.x && presetsBox.x < pasteBox.x, 'modes belong left of import');
        assert.ok(exceptionalBox.x >= pasteBox.x + pasteBox.width - 1 && qualityBox.x >= pasteBox.x + pasteBox.width - 1, 'gear settings belong right of import');
      } else {
        assert.ok(pasteBox.height >= 40 && pasteBox.width >= 100, 'import must remain a readable mobile touch target');
      }

      for (const toggle of [exceptional, quality]) {
        assert.notEqual(await toggle.getAttribute('aria-disabled'), 'true');
        const before = await toggle.getAttribute('aria-pressed');

        await toggle.click();
        assert.notEqual(await toggle.getAttribute('aria-pressed'), before);
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-pressed'), before);
      }

      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}
