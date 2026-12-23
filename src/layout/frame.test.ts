import type { Page } from 'playwright-core';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

// Every section shares one frame: the menu, the header and the title must not move between them.
// Needs an installed Chrome, or CHROME_PATH pointing at any Chromium build.
const sections = 'Все предметы,Избранное,Мои базы,Уникальные,Магические базы,Diamond Jewels,Таблички,Уровни карт,Кольцо Кулемака,Алмаз суверена,Стратегии фарма,Валюта,Экипировка'.split(',');
const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

async function frame(page: Page, section: string, width: number): Promise<string> {
  await page.goto(`${server.resolvedUrls!.local[0]}#group=${encodeURIComponent(section)}`);
  await page.reload();
  // The magic bases title sits to the right of their own sidebar on wide screens.
  const title = page.locator('.catalog .page-head h1:visible').first();
  await title.waitFor();
  await page.evaluate(() => document.fonts.ready);

  return page.evaluate(({ skipLeft }) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const menu = box(document.querySelector('.shelf')!);
    const header = box(document.querySelector('.topbar')!);
    const heading = [...document.querySelectorAll('.catalog .page-head h1')].find((element) => element.checkVisibility())!;
    const style = getComputedStyle(heading);

    return JSON.stringify({
      menu: menu.width,
      header: [header.left, header.top, header.width, header.height],
      title: [skipLeft ? 'sidebar' : box(heading).left, box(heading).top, style.fontSize, style.fontWeight],
    });
  }, { skipLeft: section === 'Магические базы' && width >= 1280 });
}

for (const width of [1728, 1280, 1024]) {
  nodeTest(`one frame for every section at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 950 } });
    // tsx wraps named functions in a helper that does not exist inside the page.
    await page.addInitScript('globalThis.__name = (value) => value');
    const expected = JSON.parse(await frame(page, sections[0], width));
    for (const section of sections.slice(1)) {
      const actual = JSON.parse(await frame(page, section, width));
      if (actual.title[0] === 'sidebar')
        actual.title[0] = expected.title[0];
      assert.deepEqual(actual, expected, section);
    }

    await page.close();
  });
}
