import { chromium } from 'playwright-core';
import { createServer } from 'vite';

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

nodeTest('catalog opens editor through More, search and workflow stay available at desktop and phone widths', async () => {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU' });

    try {
      const home = server.resolvedUrls!.local[0] + 'home';
      await page.goto(home);
      await page.locator('.home h1').waitFor();
      await page.getByRole('button', { name: width < 800 ? 'Ещё' : 'Меню', exact: true }).click();
      await page.getByRole('button', { name: 'Редактор-конструктор', exact: true }).click();
      await page.getByRole('heading', { name: 'Редактор лут-фильтра' }).waitFor();
      const workspace = page.locator('.workspace');
      const search = workspace.getByRole('searchbox', { name: 'Поиск по предмету, условию или номеру правила' });
      const preview = workspace.locator('.editor');
      const inspector = workspace.locator('.properties');
      const nav = workspace.locator('.workspace-nav');
      assert.equal(await search.count(), 1);
      assert.equal(await search.isVisible(), true);
      assert.equal(await workspace.locator('.workspace-save').count(), 1);

      if (width < 800) {
        assert.equal(await preview.isVisible(), false);
        assert.equal(await inspector.isVisible(), false);
      } else {
        assert.equal(await preview.isVisible(), true);
        assert.equal(await inspector.isVisible(), true);
      }

      await search.fill('Divine Orb');
      await search.press('Enter');
      await preview.waitFor();
      if (width < 800) {
        await nav.locator('button').nth(2).click();
        await inspector.waitFor();
        await nav.locator('button').nth(1).click();
        await preview.waitFor();
        await page.keyboard.press('/');
        await search.waitFor();
        assert.equal(await search.evaluate(input => input === document.activeElement), true);
      }

      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.getByRole('button', { name: 'Выйти в каталог', exact: true }).click();
      await workspace.waitFor({ state: 'hidden' });
      assert.equal(await page.url(), home);
    } finally {
      await page.close();
    }
  }
});

nodeTest('new selection returns preview and settings to their headings without interrupting a slider edit', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 555 }, locale: 'ru-RU' });

  try {
    await page.goto(server.resolvedUrls!.local[0] + 'home');
    await page.getByRole('button', { name: 'Меню', exact: true }).click();
    await page.getByRole('button', { name: 'Редактор-конструктор', exact: true }).click();
    const workspace = page.locator('.workspace');
    const preview = workspace.locator('.editor');
    const inspector = workspace.locator('.properties');
    const search = workspace.getByRole('searchbox', { name: 'Поиск по предмету, условию или номеру правила' });
    await search.fill('Divine Orb');
    await search.press('Enter');
    const slider = inspector.getByRole('slider', { name: 'Размер подписи' });
    await slider.waitFor();

    const scrollPanes = () => workspace.evaluate(element => ['.editor', '.properties'].map(selector => {
      const pane = element.querySelector<HTMLElement>(selector)!;
      pane.scrollTop = Math.min(80, pane.scrollHeight - pane.clientHeight);

      return pane.scrollTop;
    }));
    const readPanes = () => workspace.evaluate(element => ['.editor', '.properties'].map(selector => element.querySelector<HTMLElement>(selector)!.scrollTop));

    const before = await scrollPanes();
    assert.ok(before.every(top => top > 0));
    await slider.evaluate(input => {
      const range = input as HTMLInputElement;
      range.value = String(Number(range.value) === 45 ? 44 : Number(range.value) + 1);
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(80);
    assert.deepEqual(await readPanes(), before);

    await search.fill('');
    const differentRule = workspace.locator('.sidebar .rule-row:not(.chosen)').first();
    await differentRule.click();
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>('.workspace > .editor, .workspace > .properties')].every(element => element.scrollTop === 0));
    assert.deepEqual(await readPanes(), [0, 0]);
    assert.equal(await preview.isVisible(), true);
  } finally {
    await page.close();
  }
});
