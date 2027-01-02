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

for (const width of [390, 1728]) {
  void test(`workshop history opens on demand and Escape preserves the craft at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
    page.setDefaultTimeout(30000);
    try {
      await page.goto(server.resolvedUrls!.local[0]! + 'crafting', { waitUntil: 'domcontentloaded' });
      const picker = page.getByRole('dialog', { name: 'Вставить вещь' });
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      await picker.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
      await picker.getByRole('button', { name: 'В крафт' }).click();
      await picker.waitFor({ state: 'hidden' });
      const card = page.locator('.emulator article.item');
      const dataTransfer = await page.evaluateHandle(() => {
        const transfer = new DataTransfer();
        transfer.setData('text/plain', 'Orb of Annulment');

        return transfer;
      });
      await card.dispatchEvent('drop', { dataTransfer });
      await dataTransfer.dispose();
      await card.getByText('+34 to Dexterity', { exact: true }).waitFor({ state: 'hidden' });
      assert.ok(!(await card.innerText()).includes('+34 to Dexterity'));
      const entry = page.getByRole('button', { name: /истори|журнал/i }).first();
      await entry.waitFor({ timeout: 4000 });
      const summary = await entry.innerText();
      assert.match(summary, /1/);
      await entry.click();
      const panel = page.getByRole('dialog');
      await panel.waitFor();
      assert.match(await panel.innerText(), /Orb of Annulment/);
      assert.match(await panel.innerText(), /34 to Dexterity/);
      const bounds = await panel.boundingBox();
      assert.ok(bounds && bounds.width >= Math.min(width * 0.75, 460) && bounds.height > 180);
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
      assert.equal(await entry.evaluate(element => element === document.activeElement), true);
      assert.equal(await entry.innerText(), summary);
      assert.ok(!(await card.innerText()).includes('+34 to Dexterity'), 'Esc must not undo the orb');
      await entry.click();
      assert.match(await panel.innerText(), /34 to Dexterity/);
    } finally {
      await page.close();
    }
  });
}
