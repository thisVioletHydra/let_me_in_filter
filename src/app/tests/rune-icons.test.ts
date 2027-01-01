import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { isCurrentAugment } from '../../features/crafting/sim/current-augments.ts';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';
import data from '../../features/crafting/data/craft-sim.json' with { type: 'json' };

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

void test('every current rune, including wrong-class search results, has a loaded real raster icon', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 940 } });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const workshop = page.locator('.emulator');
    const base = workshop.locator('.base .open');

    await base.click();
    const picker = page.getByRole('dialog', { name: 'Выбор базы' });

    await picker.getByRole('searchbox').fill('Rusted Cuirass');
    await picker.locator('button[data-base]').filter({ hasText: 'Rusted Cuirass' }).first().click();
    await picker.waitFor({ state: 'hidden' });

    const runes = data.augments.filter(entry => entry.kind === 'Rune' && isCurrentAugment(entry));
    const names = new Set(runes.map(entry => entry.name));
    const search = workshop.getByRole('searchbox', { name: 'Поиск валюты' });
    const bad: string[] = [];

    for (const term of ['Rune', 'Legacy of ', ...[...names].filter(name => !/Rune|Legacy of /u.test(name))]) {
      await search.fill(term);
      const expected = [...names].filter(name => name.toLowerCase().includes(term.toLowerCase()));
      const buttons = workshop.locator('button[data-peek]').filter({ visible: true });

      // Wait for the search/update and browser image decode, but never confuse absence of img with network failures.
      await page.waitForFunction(name => [...document.querySelectorAll('.emulator button[data-peek]')].some(element => element.getAttribute('data-peek') === name && element.getClientRects().length), expected[0]);
      const found = await buttons.evaluateAll(async (elements, labels) => {
        return Promise.all(elements.filter(element => labels.includes(element.getAttribute('data-peek') ?? '')).map(async element => {
          const image = element.querySelector('img');

          if (image)
            await image.decode().catch(() => {});

          return { name: element.getAttribute('data-peek'), loaded: Boolean(image?.naturalWidth && image.naturalHeight), raster: image?.currentSrc ?? '' };
        }));
      }, expected);

      for (const name of expected) {
        const entry = found.find(entry => entry.name === name);
        if (!entry?.loaded || !entry.raster)
          bad.push(name);
      }
    }

    assert.deepEqual(bad, [], 'missing current rune icons (or no corresponding search results)');
  } finally {
    await page.close();
  }
});
