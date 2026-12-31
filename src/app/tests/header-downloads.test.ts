import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { expeditionWindowsUrl } from '#shared/catalog/public-links.ts';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

nodeTest('header keeps online filter visible and groups downloads in More on desktop and phone', async () => {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 800, locale: 'ru-RU' });

    try {
      await page.goto(server.resolvedUrls!.local[0] + 'waystones');
      await page.locator('.catalog .page-head h1:visible').first().waitFor();

      const more = page.getByRole('button', { name: width < 800 ? 'Ещё' : 'Меню', exact: true });
      const header = page.locator('.topbar');
      const expedition = page.getByRole('link', { name: 'Скачать «Экспедицию» для Windows', exact: true });
      const download = page.getByRole('button', { name: /^(Скачать \.filter|Экспорт)$/ });
      assert.equal(await header.locator('.online-link').isVisible(), true);
      assert.equal(await more.isVisible(), true);
      assert.equal(await expedition.count(), 0);
      assert.equal(await download.count(), 0);
      if (width < 800) {
        assert.equal(await header.locator('.market-rates').isVisible(), false);
        assert.ok(await header.evaluate(element => element.clientHeight < 80));
        await more.tap();
      } else {
        await more.focus();
        await more.press('Enter');
      }

      assert.equal(await expedition.count(), 1);
      assert.equal(await expedition.getAttribute('href'), expeditionWindowsUrl);
      assert.equal(await download.count(), 1);

      await page.keyboard.press('Escape');
      assert.equal(await header.locator('#header-menu').isVisible(), false);
      assert.equal(await more.evaluate(button => button === document.activeElement), true);

      await more.click();
      const exported = page.waitForEvent('download');
      await download.click();
      assert.equal((await exported).suggestedFilename(), 'let_me_in.filter');
      assert.equal(await header.locator('#header-menu').isVisible(), false);
    } finally {
      await page.close();
    }
  }
});
