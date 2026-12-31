import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => { await server.listen(); });
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

for (const english of [false, true]) {
  nodeTest(`mobile unique filters and first-fold results, ${english ? 'EN' : 'RU'}`, async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: english ? 'en-US' : 'ru-RU' });
    await page.goto(server.resolvedUrls!.local[0] + (english ? 'en/uniques' : 'uniques'));
    const uniques = page.locator('.uniques');
    const entries = uniques.locator('.ranking .entry');
    await entries.nth(3).waitFor();
    await page.evaluate(() => document.fonts.ready);
    const fits = await entries.nth(3).evaluate(element => element.getBoundingClientRect().bottom <= window.innerHeight);
    assert.ok(fits, 'two complete rows visible on the first fold');
    assert.equal(await uniques.locator('#unique-slots').isVisible(), false);
    const filters = uniques.getByRole('button', { name: english ? /^Filters/u : /^Фильтры/u });
    await filters.click();
    const dialog = uniques.locator('dialog[open]');
    await dialog.waitFor();
    const categories = dialog.locator('.filter-categories button');
    const category = categories.nth(1);
    const label = await category.locator('span').textContent();
    await category.click();
    await dialog.waitFor({ state: 'hidden' });
    const chip = uniques.locator('.active-chips button').first();
    await chip.waitFor();
    assert.equal(await chip.textContent(), label);
    assert.ok((await filters.textContent())?.includes('1'));
    await chip.click();
    assert.equal(await uniques.locator('.active-chips button').count(), 0);
    await filters.click();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await filters.evaluate(element => document.activeElement === element), 'focus returns to filter opener');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.close();
  });
}

for (const section of ['favorites', 'recent']) {
  for (const english of [false, true]) {
    nodeTest(`empty ${section} has a clear way to open catalog, ${english ? 'EN' : 'RU'}`, async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: english ? 'en-US' : 'ru-RU' });
      await page.goto(server.resolvedUrls!.local[0] + (english ? 'en/' : '') + section);
      const collection = page.locator('.collection');
      const empty = collection.locator('.history-empty');
      await empty.waitFor();
      const heading = section === 'favorites' ? english ? 'No favorite items' : 'Нет избранных предметов' : english ? 'No recently viewed items' : 'История просмотров пуста';
      await empty.getByRole('heading', { name: heading }).waitFor();
      assert.equal(await collection.locator('.lookup, .filters, .views').count(), 0);
      await empty.getByRole('button', { name: english ? 'Open catalog' : 'Открыть каталог' }).click();
      await page.waitForURL(url => ['/', '/en/', '/all-items', '/all-items/', '/en/all-items', '/en/all-items/'].includes(url.pathname));
      await collection.locator('.tiles button').first().waitFor();
      await page.close();
    });
  }
}

nodeTest('saved favorites and recent still show filters; empty search is not a blank shelf', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  await page.addInitScript(`localStorage.setItem('loot.favorites', '["Divine Orb"]'); localStorage.setItem('loot.recent', '["Chaos Orb"]');`);

  for (const section of ['favorites', 'recent']) {
    await page.goto(server.resolvedUrls!.local[0] + section);
    const collection = page.locator('.collection');
    await collection.locator('.tiles button').first().waitFor();
    await collection.locator('.lookup input').fill('test_no_matching_item_493832');
    await collection.getByRole('heading', { name: 'Нет подходящих предметов' }).waitFor();
    assert.equal(await collection.locator('.history-empty').count(), 0);
    await collection.getByRole('button', { name: 'Сбросить фильтры', exact: true }).click();
    await collection.locator('.tiles button').first().waitFor();
  }

  await page.close();
});
