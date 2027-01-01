import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

for (const [width, locale] of [[390, 'ru-RU'], [1440, 'en-US']] as const) {
  void test('deprecated mechanics archive is accessible from rules, not main navigation, at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale, reducedMotion: 'reduce', serviceWorkers: 'block' });
    page.setDefaultTimeout(12000);
    try {
      await page.goto(server.resolvedUrls!.local[0]! + (locale === 'en-US' ? 'en/crafting-rules' : 'crafting-rules'));
      const rules = page.locator('.rules');
      await rules.waitFor();
      const before = await rules.locator('[data-rule]').evaluateAll(nodes => nodes.map(node => [node.getAttribute('data-rule'), node.getAttribute('data-number')]));
      assert.ok(before.length > 70);
      const title = /отменённые механики|deprecated mechanics|deprecated/iu;
      assert.equal(await page.getByRole('navigation').getByRole('button', { name: title }).count(), 0);
      const archive = rules.getByRole('button', { name: title });
      await archive.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const contents = await dialog.innerText();
      assert.match(contents, /1\.0/u);
      assert.match(contents, /Fracturing Orb/iu);
      assert.match(contents, /Vision Rune/iu);
      assert.match(contents, /Kingsguard/iu);
      assert.match(contents, /Flux/iu);
      assert.match(contents, /замен|вместо|replacement|instead|alternative/iu);
      assert.ok(await dialog.getByRole('link').count() >= 5);
      assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await dialog.getByRole('button', { name: /закрыть|close/iu }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.deepEqual(await rules.locator('[data-rule]').evaluateAll(nodes => nodes.map(node => [node.getAttribute('data-rule'), node.getAttribute('data-number')])), before);
      assert.equal(await dialog.isVisible(), false);
    } finally {
      await page.close();
    }
  });
}
