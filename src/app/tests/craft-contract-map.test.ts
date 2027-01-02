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

for (const width of [1440, 390]) {
  void test(`contract map and real Focus outcomes remain accessible at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU' });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting-rules/contracts');
      const graph = page.locator('.contracts');
      await graph.locator('.branch button').last().click();
      assert.match(await graph.locator('#contract-inspector').innerText(), /не расходуются/u);
      await graph.locator('select').first().selectOption('reference');
      const branches = graph.locator('.branch button');
      assert.equal(await branches.count(), 1);
      assert.match(await branches.innerText(), /недоступно/u);
      await graph.getByRole('button', { name: /Разобрать Voodoo Focus/u }).focus();
      await page.keyboard.press('Enter');
      const moves = graph.locator('.steps button');
      await moves.first().waitFor();
      assert.equal(await moves.count(), 9);
      assert.equal(await moves.locator('.mismatch').count(), 0);
      assert.match(await moves.nth(1).innerText(), /Отказ/u);
      await moves.nth(1).click();
      assert.match(await graph.locator('#trace-outcome').innerText(), /Расход валюты: 0/u);
      assert.match(await moves.nth(7).innerText(), /Применено/u);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.getByRole('button', { name: 'Таблица правил' }).click();
      await page.locator('.rules [data-rule]').first().waitFor();
    } finally {
      await page.close();
    }
  });
}
