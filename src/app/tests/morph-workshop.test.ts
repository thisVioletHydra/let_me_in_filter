import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => { await server.listen(); });
test.after(async () => { await browser.close();
  await server.close();
});

for (const width of [390, 1728]) {
  void test(`workshop: find a morph rune, select it, then find it only once by name at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, hasTouch: width === 390 });
    page.setDefaultTimeout(20000);
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.locator('.emulator .base .open').click();
      const picker = page.getByRole('dialog', { name: 'Выбор базы' });
      await picker.getByRole('searchbox').fill('Stocky Mitts');
      await picker.locator('button[data-base]').filter({ hasText: 'Stocky Mitts' }).first().click();
      await picker.waitFor({ state: 'hidden' });
      const workshop = page.locator('.emulator');
      await workshop.getByRole('button', { name: /^Мета[‐‑– -]?крафт$/iu }).click();
      const astrid = workshop.locator('button[data-peek="Astrid\'s Creativity"]:visible');
      const detail = workshop.locator('summary[aria-label="Подробнее: Astrid\'s Creativity"]');
      await detail.waitFor();
      await detail.focus();
      await page.keyboard.press('Enter');
      assert.equal(await detail.locator('..').getAttribute('open'), '');
      assert.equal(await astrid.getAttribute('aria-pressed'), 'false');
      await page.keyboard.press('Enter');
      assert.equal(await detail.locator('..').getAttribute('open'), null);
      await astrid.click();
      assert.equal(await astrid.getAttribute('aria-pressed'), 'true');
      assert.equal(await workshop.locator('button[data-peek="Iron Rune"]:visible').count(), 0);
      await workshop.getByRole('searchbox', { name: 'Поиск валюты' }).fill("Astrid's");
      await astrid.first().waitFor();
      assert.equal(await astrid.count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}

test('default unsocketable base exposes the whole morph guide without offering application', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, locale: 'ru-RU' });

  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const workshop = page.locator('.emulator');
    await workshop.getByRole('button', { name: 'Мета-крафт', exact: true }).click();
    const morphs = workshop.locator('[data-group]').filter({ has: page.getByRole('button', { name: /Только подходящие|Показать все/u }) }).locator('button[data-peek]');
    assert.equal(await morphs.count(), 15);
    assert.ok(await morphs.evaluateAll(buttons => buttons.every(button => button.getAttribute('aria-disabled') === 'true' && button.getAttribute('draggable') === 'false')));
    await workshop.getByRole('button', { name: 'Только подходящие', exact: true }).click();
    assert.equal(await morphs.count(), 0);
    await workshop.getByRole('button', { name: 'Показать все', exact: true }).click();
    assert.equal(await morphs.count(), 15);
  } finally {
    await page.close();
  }
});

test('wide workshop keeps quality below orbs and idols in the first-class socket shelf', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 }, locale: 'ru-RU' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const bench = page.locator('.emulator');
    await bench.locator('.item').waitFor();
    const quality = bench.locator('[data-group="Качество"]');
    const orb = bench.getByRole('button', { name: 'Orb of Transmutation', exact: true });
    const orbBox = await orb.boundingBox();
    const qualityBox = await quality.boundingBox();
    const itemBox = await bench.locator('.item').boundingBox();

    assert.ok(orbBox && qualityBox && itemBox);
    assert.ok(qualityBox.y >= orbBox.y + orbBox.height - 1, 'quality should follow orbs vertically');
    assert.ok(qualityBox.x + qualityBox.width <= itemBox.x + 1, 'quality belongs to the left of the item');
    assert.ok(await quality.getByRole('button', { name: 'Flesh Catalyst', exact: true }).isVisible());

    await bench.locator('.base .open').click();
    const picker = page.getByRole('dialog', { name: 'Выбор базы' });
    await picker.getByRole('searchbox').fill('Stocky Mitts');
    await picker.locator('button[data-base]').filter({ hasText: 'Stocky Mitts' }).first().click();
    const inserts = bench.getByRole('group', { name: 'Вставки' });
    const buttons = inserts.getByRole('button');
    assert.equal((await buttons.first().innerText()).trim(), 'Мета-крафт');

    for (const name of ['Руны', 'Ядра душ', 'Идолы'])
      assert.ok(await inserts.getByRole('button', { name, exact: true }).isVisible(), name);

    const idols = inserts.getByRole('button', { name: 'Идолы', exact: true });
    await idols.click();
    assert.equal(await idols.getAttribute('aria-pressed'), 'true');
    assert.equal(await bench.locator('[data-group="Идолы"]').count(), 1);
  } finally {
    await page.close();
  }
});

for (const width of [390, 1728]) {
  test(`old saved tab opens a compact, single-column meta list at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU' });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.locator('.emulator .item').waitFor();
      await page.evaluate(() => {
        const key = 'loot-craft-v1';
        const saved = JSON.parse(sessionStorage.getItem(key)!);
        Object.assign(saved, { socket: 'Морф-крафт', tab: 'Морф-крафт' });
        sessionStorage.setItem(key, JSON.stringify(saved));
      });
      await page.reload();
      const workshop = page.locator('.emulator');
      await workshop.locator('.item').waitFor();
      const tab = workshop.getByRole('button', { name: 'Мета-крафт', exact: true });
      assert.equal(await tab.count(), 1, 'old label must resolve to the renamed category');
      assert.equal(await tab.getAttribute('aria-pressed'), 'true');
      const rows = workshop.locator('[data-group]').filter({ has: page.locator('[data-peek="Raven-Touched Shard"]') }).locator('button[data-peek]:visible');
      assert.equal(await rows.count(), 15);
      const rects = await rows.evaluateAll(nodes => nodes.map(node => {
        const { x, y, height, bottom } = node.getBoundingClientRect();

        return { x, y, height, bottom };
      }));
      assert.ok(rects.every((row, index) => !index || row.y >= rects[index - 1]!.bottom - 1), 'one entry on each line');
      assert.ok(rects.every(row => Math.abs(row.x - rects[0]!.x) <= 2), 'row starts align');
      const medianHeight = rects.map(row => row.height).sort((a, b) => a - b)[7]!;
      assert.ok(medianHeight <= 64, `typical entry is too tall: ${medianHeight}px`);
      const tinyScrollers = await rows.first().evaluate(element => {
        let node: HTMLElement | null = element.parentElement;
        const found: string[] = [];
        while (node && !node.matches('.emulator')) {
          if (/auto|scroll/u.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight + 2 && node.clientHeight < 130)
            found.push(node.tagName);

          node = node.parentElement;
        }

        return found;
      });
      assert.deepEqual(tinyScrollers, [], 'no scroll box only one or two rows high');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}
