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

void test('Annulment reports the rolled value and keeps it in history after reload, until undo', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0]! + 'crafting');
    const card = page.locator('.emulator article.item');
    const picker = page.getByRole('dialog', { name: 'Вставить вещь' });
    await page.getByRole('button', { name: 'Вставить вещь' }).click();
    await picker.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
    await picker.getByRole('button', { name: 'В крафт' }).click();
    await picker.waitFor({ state: 'hidden' });
    const removed = '+34 to Dexterity';
    assert.ok((await card.innerText()).includes(removed));
    const transfer = await page.evaluateHandle(() => {
      const payload = new DataTransfer();
      payload.setData('text/plain', 'Orb of Annulment');

      return payload;
    });
    await card.dispatchEvent('drop', { dataTransfer: transfer });
    await transfer.dispose();
    const notice = page.locator('.emulator .result[aria-live]');
    const entry = page.getByRole('button', { name: /^История /u });
    const history = page.getByRole('dialog', { name: 'Журнал крафта' }).locator('ol li').filter({ hasText: 'Orb of Annulment' });
    await notice.waitFor();
    assert.ok((await notice.innerText()).includes(removed), await notice.innerText());
    await entry.click();
    assert.ok((await history.innerText()).includes(removed), await history.innerText());
    await page.reload();
    await entry.click();
    await history.waitFor();
    assert.ok((await history.innerText()).includes(removed));
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Шаг назад' }).click();
    assert.ok((await card.innerText()).includes(removed));
    await entry.click();
    assert.equal(await history.count(), 0);
  } finally {
    await page.close();
  }
});
