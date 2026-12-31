import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { universalTabletQuery, wholeOnly } from '#features/tablets/tablet-offers.ts';
import { uniqueTabletQuery } from '#features/tablets/tablet-uniques.ts';
import { gemTrade, gemVariants, topGems } from '#features/gems/gem-prices.ts';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const screenshots = process.env.AUDIT_SHOTS;

test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

test('tablet search explains language and charges and copies exactly the displayed query', async () => {
  for (const locale of ['ru', 'en']) {
    const context = await browser.newContext({
      viewport: { width: locale === 'ru' ? 390 : 1440, height: 844 },
      locale: locale === 'ru' ? 'ru-RU' : 'en-US',
      permissions: ['clipboard-read', 'clipboard-write'],
      serviceWorkers: 'block',
    });

    try {
      const page = await context.newPage();
      const base = server.resolvedUrls!.local[0]! + (locale === 'en' ? 'en/' : '');

      await page.goto(base + 'tablets');
      const search = page.locator('#tablet-query');
      const copy = page.locator('.copy-result button');
      const charge = page.locator('.copy input[type="checkbox"]');

      await search.waitFor();
      assert.equal(await search.inputValue(), universalTabletQuery('EN'));
      assert.match(await page.locator('.copy-head').innerText(), locale === 'en' ? /Tablet stash search/u : /Поиск табличек в тайнике/u);
      await page.locator('.copy .language').getByRole('button', { name: 'RU', exact: true }).click();
      assert.equal(await search.inputValue(), universalTabletQuery('RU'));
      await charge.check();
      assert.equal(await search.inputValue(), wholeOnly(universalTabletQuery('RU'), 'RU', true));
      await copy.click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await search.inputValue());
      assert.match(await copy.innerText(), locale === 'en' ? /Copied/u : /Скопировано/u);
      assert.ok(await search.evaluate(node => node.getBoundingClientRect().right <= innerWidth));
      assert.ok(await copy.evaluate(node => node.getBoundingClientRect().height >= 44));
      await page.waitForFunction(() => !document.getElementById('boot') || getComputedStyle(document.getElementById('boot')!).opacity === '0');

      if (screenshots) {
        await page.locator('.tablet-page').evaluate(node => { node.scrollTop = 0; });
        await page.screenshot({ path: screenshots + '/tablets-' + locale + '.png' });
      }

      await page.locator('.tablet-page .kinds').getByRole('button').last().click();
      await page.waitForURL(/\/tablets\/unique\/?$/u);
      assert.equal(await search.inputValue(), uniqueTabletQuery('RU'));
      assert.equal(await charge.count(), 0);
    } finally {
      await context.close();
    }
  }
});

test('mobile sort shares comparator and direction with desktop; trade links stay intact', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });

  try {
    const page = await context.newPage();

    await page.goto(server.resolvedUrls!.local[0]! + 'skill-gems');
    const sortControl = page.locator('#gem-sort');
    const rowTrade = page.locator('tbody tr').first().locator('td.main a');
    const rows = topGems('skill');

    await sortControl.waitFor();
    assert.equal(await sortControl.inputValue(), 'main-desc');
    assert.ok(await sortControl.evaluate(node => node.getBoundingClientRect().height >= 44));
    await sortControl.selectOption('name-asc');
    const first = [...rows].sort((a, b) => a.name.localeCompare(b.name))[0]!;

    assert.equal(await rowTrade.getAttribute('href'), gemTrade(first.name, gemVariants[0]));
    await sortControl.selectOption('name-desc');
    const last = [...rows].sort((a, b) => b.name.localeCompare(a.name))[0]!;

    assert.equal(await rowTrade.getAttribute('href'), gemTrade(last.name, gemVariants[0]));
    assert.ok(await rowTrade.evaluate(node => node.getBoundingClientRect().height >= 44 && node.getBoundingClientRect().width >= 44));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.waitForFunction(() => !document.getElementById('boot') || getComputedStyle(document.getElementById('boot')!).opacity === '0');

    if (screenshots) await page.screenshot({ path: screenshots + '/gems-ru-390.png' });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('thead button').first().waitFor();
    assert.equal(await page.locator('thead th.name').getAttribute('aria-sort'), 'descending');
    await page.locator('thead button').first().click();
    assert.equal(await rowTrade.getAttribute('href'), gemTrade(first.name, gemVariants[0]));

    if (screenshots) await page.screenshot({ path: screenshots + '/gems-ru-1440.png' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(server.resolvedUrls!.local[0]! + 'en/skill-gems');
    await sortControl.waitFor();
    const options = await sortControl.locator('option').allTextContents();

    assert.ok(options.includes('21/20: highest price first'));
    await sortControl.selectOption('alt-asc');

    const sorted = [...rows].sort((a, b) => {
      if (!a.alt || !b.alt) return Number(!a.alt) - Number(!b.alt);

      return a.alt.amount - b.alt.amount;
    });

    assert.equal(await rowTrade.getAttribute('href'), gemTrade(sorted[0]!.name, gemVariants[0]));
    assert.ok(await rowTrade.evaluate(node => node.getBoundingClientRect().right <= innerWidth));
  } finally {
    await context.close();
  }
});
