import type { Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

// Switching a tab of the craft emulator must not move anything (the owner hates it). Scrollbars are
// shown, as on a Mac with a mouse: a headless browser hides them and would miss the shift.
const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch({ ...process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }, ignoreDefaultArgs: ['--hide-scrollbars'] });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

const places = (page: Page) => page.evaluate(() => JSON.stringify(['.item', '.stash', '.resources', '.sockets', '.icons:last-child', '.actions'].map((name) => {
  const box = document.querySelector(`.emulator ${name}`)?.getBoundingClientRect();

  return box && [name, Math.round(box.left), Math.round(box.top), Math.round(box.width), name === '.icons:last-child' ? 0 : Math.round(box.height)];
})));

for (const [width, height] of [[1728, 950], [1500, 820], [1366, 700]] as const) {
  nodeTest(`tabs of the emulator move nothing at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${server.resolvedUrls!.local[0]}crafting`);
    await page.locator('.emulator .item').waitFor();

    for (const base of ['Vaal Gloves', 'Lazuli Ring', 'Crude Bow']) {
      await page.locator('.emulator .strip button').first().click();
      await page.getByRole('dialog').getByRole('searchbox').fill(base);
      await page.getByRole('dialog').getByRole('button', { name: base }).first().click();
      await page.evaluate(() => document.fonts.ready);
      const before = await places(page);
      const tabs = page.locator('.emulator .board .chips button');

      for (let index = 0; index < await tabs.count(); index++) {
        await tabs.nth(index).click();
        const after = await places(page);
        // A small window has one list, whose height follows the tabs above it.
        if (height >= 820)
          assert.equal(after, before, `${base}, tab ${await tabs.nth(index).textContent()}`);
        else
          assert.equal(await page.evaluate(() => Math.round(document.querySelector('.emulator .item')!.getBoundingClientRect().left)), JSON.parse(before)[0][1], base);
      }
    }

    await page.close();
  });
}
