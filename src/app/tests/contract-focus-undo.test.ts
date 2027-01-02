import type { Page } from 'playwright-core';
import type { CraftSession } from '../../features/crafting/craft-session.ts';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

async function use(page: Page, name: string) {
  const transfer = await page.evaluateHandle(name => {
    const data = new DataTransfer();

    data.setData('text/plain', name);

    return data;
  }, name);
  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

const pasteText = await fsPromises.readFile(new URL('../../features/crafting/fixtures/gale-barrier.txt', import.meta.url), 'utf8');

async function boundary(page: Page) {
  return page.evaluate(() => {
    const { item, spent, omens, log, attempts, past } = JSON.parse(sessionStorage.getItem('loot-craft-v1')!) as CraftSession;

    return { item, spent, omens, log, attempts, depth: past.length };
  });
}

void test('workshop paste → fracture → refused repeat → undo restores the actual item, bill and history', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 940 }, reducedMotion: 'reduce' });
  try {
    await page.addInitScript(() => { Math.random = () => .55; });
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    await page.getByRole('button', { name: 'Вставить вещь' }).click();
    const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

    await dialog.getByRole('textbox').fill(pasteText);
    await dialog.getByRole('button', { name: 'В крафт' }).click();
    await dialog.waitFor({ state: 'hidden' });
    const before = await boundary(page);
    assert.equal(before.item.base.name, 'Voodoo Focus');
    assert.equal(before.item.level, 33);
    assert.equal(before.item.mods.length, 6);
    await use(page, 'Fracturing Orb');
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem('loot-craft-v1')!).spent['Fracturing Orb'] === 1);
    const after = await boundary(page);
    assert.equal(after.item.mods.filter(mod => mod.fractured).length, 1);
    assert.equal(after.depth, before.depth + 1);

    for (const action of ['Fracturing Orb', 'Essence of the Abyss', 'Ancient Rib']) {
      await use(page, action);
      assert.deepEqual(await boundary(page), after, action + ' must not spend, roll or create an undo entry');
    }

    await page.getByRole('button', { name: 'Шаг назад', exact: true }).click();
    assert.deepEqual(await boundary(page), before);
  } finally {
    await page.close();
  }
});
