import type { Page } from 'playwright-core';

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

const sample = "Rarity: Unique\nPale Sovereign's Demand\nDiamond\nGrants Lesser Leadership Affinity\nGrants Moderate Leadership Affinity";

async function ready(page: Page) {
  await page.goto(server.resolvedUrls!.local[0] + 'sovereign-diamond');
  await page.getByRole('heading', { name: /Pale Sovereign/u }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function hasTotal(page: Page, active: number, total: number) {
  // Text can be a compact fraction, or Russian prose. The actual visual region
  // must be above the fold, not only present somewhere deep in the page.
  const count = new RegExp('(?:^|\\D)' + active + '\\s*(?:из|/)\\s*' + total + '(?:$|\\D)', 'u');
  const candidates = page.getByText(count);
  const bounds = await candidates.evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();

    return { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
  }));
  assert.ok(bounds.some(rect => rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.bottom <= 900), 'visible above-fold active/total ' + active + '/' + total);
}

for (const width of [390, 1440]) {
  void test('sovereign opens on a readable, immediately useful calculator at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      await ready(page);
      const title = page.getByRole('heading', { name: /Pale Sovereign/u });
      assert.ok(await title.isVisible());
      const panel = page.locator('.diamond');
      assert.match(await panel.innerText(), /одна вещь|один предмет|1 вещь|1 предмет/iu);
      assert.match(await panel.innerText(), /тег/iu);
      await hasTotal(page, 0, 8);
      assert.ok(await panel.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}

void test('paste two affinities with the same tag: one count unlocks both, and top-builds remains navigable', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await ready(page);
    await page.getByRole('textbox', { name: /Текст самоцвета/iu }).fill(sample);
    await page.getByRole('button', { name: /Разобрать/iu }).click();
    // Partial selection must show both effects, not merely a count of properties.
    const section = page.locator('.diamond');
    await section.getByText(/Приспешники имеют 12% увеличение здоровья|Приспешники имеют 12% увеличение максимума здоровья/u).first().waitFor();
    await hasTotal(page, 0, 8);
    // Prefer an accessible name identifying the shared Minion-tag count. A
    // numerical button within a tag/affinity panel remains an acceptable UI.
    const named = section.getByRole('button', { name: /(?:2\s*(?:вещ|предмет).*(?:Minion|Приспешник)|(?:Minion|Приспешник).*2)/iu });
    const fallback = section.getByRole('button', { name: '2', exact: true });
    if (await named.count())
      await named.first().click();
    else
      await fallback.first().click();

    await hasTotal(page, 4, 8);
    assert.match(await section.innerText(), /открыт|актив|разблок/iu);
    assert.match(await section.innerText(), /закрыт|заблок|неактив|нужно ещё|ещё.*вещ/iu);
  } finally {
    await page.close();
  }
});

void test('top-builds tab keeps the route back to calculator', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await ready(page);
    const section = page.locator('.diamond');
    await page.getByRole('button', { name: /Топы по билдам/iu }).click();
    await page.getByRole('combobox', { name: 'Билд' }).waitFor();
    await page.getByRole('button', { name: /В конструктор/iu }).first().click();
    await page.getByRole('button', { name: /Конструктор/iu }).first().waitFor();
    assert.ok(await section.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  } finally {
    await page.close();
  }
});
