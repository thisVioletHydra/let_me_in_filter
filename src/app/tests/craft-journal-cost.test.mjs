// Mount the real journal with deterministic quoted / unquoted materials, not a live price feed.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

void test('journal keeps historical results, distinguishes missing quotes and closes without changing the item', async () => {
  const server = await createServer({ server: { port: 0, strictPort: false }, logLevel: 'error' });
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    await server.listen();
    const page = await browser.newPage({ viewport: { width: 390, height: 850 } });
    const origin = server.resolvedUrls.local[0];
    await page.route('**/journal-fixture.html', route => route.fulfill({ contentType: 'text/html', body: '<meta charset="utf-8"><main id="fixture"></main>' }));
    await page.goto(origin + 'journal-fixture.html');
    await page.evaluate(async () => {
      const component = (await import('/src/features/crafting/CraftHistory.vue')).default;
      const { createApp, h, reactive } = await import('/@id/vue');
      const state = reactive({
        log: Array.from({ length: 12 }, (_, index) => ({ name: 'Chaos Orb', total: index + 1, got: 'Свойство №' + (index + 1) })),
        bill: { total: 12, rows: [{ name: 'Chaos Orb', count: 10, cost: 12 }, { name: 'Unknown Orb', count: 2, cost: undefined }], date: '1 января', link: 'https://www.pathofexile.com/trade2' },
        note: 'Проверочный источник',
        source: undefined,
        roomy: false,
        spriteFor: () => undefined,
      });
      window.journalFixture = state;
      createApp({ render: () => h(component, state) }).mount('#fixture');
    });
    const history = page.getByRole('button', { name: 'История 12' });
    const expenses = page.getByRole('button', { name: 'Расходы от 12 div' });
    await expenses.click();
    const modal = page.getByRole('dialog', { name: 'Журнал крафта' });
    assert.match(await modal.innerText(), /Unknown Orb ×2: цены нет/u);
    assert.equal(await modal.getByRole('link', { name: 'Цена базы на трейде' }).getAttribute('href'), 'https://www.pathofexile.com/trade2');
    await modal.getByRole('button', { name: 'История' }).click();
    assert.equal(await modal.locator('li').count(), 12);
    assert.match(await modal.locator('li').last().innerText(), /Свойство №1$/u);
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'hidden' });
    assert.ok(await expenses.evaluate(element => element === document.activeElement));
    assert.ok(await history.isVisible());
    await page.evaluate(() => { window.journalFixture.bill.rows[0].cost = undefined; });
    await page.getByRole('button', { name: 'Расходы нет цен' }).waitFor();
  } finally {
    await browser.close();
    await server.close();
  }
});
