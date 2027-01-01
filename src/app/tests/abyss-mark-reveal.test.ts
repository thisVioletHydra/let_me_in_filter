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

async function use(page: Page, name: string) {
  const transfer = await page.evaluateHandle(name => {
    const data = new DataTransfer();

    data.setData('text/plain', name);

    return data;
  }, name);
  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

void test('the Mark workflow can select a real desecrated Focus modifier in mobile workshop', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 940 }, reducedMotion: 'reduce' });
  try {
    await page.addInitScript(() => { Math.random = () => .99; });
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    await page.getByRole('button', { name: 'Вставить вещь' }).click();
    const paste = page.getByRole('dialog', { name: 'Вставить вещь' });

    await paste.getByRole('textbox').fill('Item Class: Foci\nRarity: Rare\nSpell Focus\nVoodoo Focus\n--------\nItem Level: 82\n--------\n+1 to Level of all Spell Skills\n+90 to maximum Energy Shield\n92% increased Energy Shield\n25% increased Cast Speed\n54% increased Critical Hit Chance for Spells\n32% increased Critical Spell Damage Bonus');
    await paste.getByRole('button', { name: 'В крафт' }).click();
    const card = page.locator('.emulator article.item');

    await use(page, 'Essence of the Abyss');
    await use(page, 'Preserved Rib');
    const hidden = card.getByRole('button', { name: /Скрытое свойство: открыть/u });

    await hidden.click();
    const dialog = page.getByRole('dialog', { name: 'Выбери свойство' });

    await dialog.waitFor({ timeout: 2000 });
    assert.ok(await dialog.locator('button.option').count() > 0);
    await dialog.getByRole('button', { name: 'Что может выпасть' }).click();
    const possibilities = dialog.locator('.all');

    assert.ok(await possibilities.locator('li').count() > 0);
    assert.doesNotMatch(await possibilities.innerText(), /≈\s*\d+(?:[.,]\d+)?%/u);
    await dialog.getByRole('button', { name: 'Что может выпасть' }).click();
    await dialog.locator('button.option').first().click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await hidden.count(), 0);
    assert.equal(await card.locator('li.desecrated').count(), 1);
    assert.equal(await card.locator('.words ul > li').count(), 6);
    assert.match(await card.innerText(), /\+1 to Level of all Spell Skills|\+1 к уровню всех умений чар/u);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally {
    await page.close();
  }
});
