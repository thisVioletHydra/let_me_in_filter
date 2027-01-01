import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => { await server.listen(); });
test.after(async () => { await browser.close();
  await server.close();
});

for (const width of [390, 1728]) {
  void test(`workshop: find a morph rune, select it, then find it only once by name at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, hasTouch: width === 390 });
    page.setDefaultTimeout(20000);
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.locator('.emulator .base .open').click();
      const picker = page.getByRole('dialog', { name: 'Выбор базы' });
      await picker.getByRole('searchbox').fill('Stocky Mitts');
      await picker.locator('button[data-base]').filter({ hasText: 'Stocky Mitts' }).first().click();
      await picker.waitFor({ state: 'hidden' });
      const workshop = page.locator('.emulator');
      await workshop.getByRole('button', { name: /^Морф[‐‑– -]?крафт$/iu }).click();
      const astrid = workshop.locator('button[data-peek="Astrid\'s Creativity"]:visible');
      await astrid.click();
      assert.equal(await astrid.getAttribute('aria-pressed'), 'true');
      assert.equal(await workshop.locator('button[data-peek="Iron Rune"]:visible').count(), 0);
      await workshop.getByRole('searchbox', { name: 'Поиск валюты' }).fill("Astrid's");
      await astrid.first().waitFor();
      assert.equal(await astrid.count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}

test('default unsocketable base exposes the whole morph guide without offering application', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, locale: 'ru-RU' });

  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const workshop = page.locator('.emulator');
    await workshop.getByRole('button', { name: 'Морф-крафт', exact: true }).click();
    const morphs = workshop.locator('[data-group="Морф-крафт"] .grid button[data-peek]');
    assert.equal(await morphs.count(), 15);
    assert.ok(await morphs.evaluateAll(buttons => buttons.every(button => button.getAttribute('aria-disabled') === 'true' && button.getAttribute('draggable') === 'false')));
    await workshop.getByRole('button', { name: 'Только подходящие', exact: true }).click();
    assert.equal(await morphs.count(), 0);
    await workshop.getByRole('button', { name: 'Показать все', exact: true }).click();
    assert.equal(await morphs.count(), 15);
  } finally {
    await page.close();
  }
});
