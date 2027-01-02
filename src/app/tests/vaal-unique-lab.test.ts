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

for (const width of [1728, 390]) {
  void test(`Vaal laboratory is usable at ${width}px and never changes the item or cost`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'reduce' });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const paste = page.getByRole('dialog', { name: 'Вставить вещь' });

      await paste.getByRole('textbox').fill("Rarity: Unique\nThe Flesh Poppet\nVicious Talisman\n--------\nItem Level: 80\n--------\n90% increased Physical Damage\n--------\nCorrupted");
      await paste.getByRole('button', { name: 'В крафт' }).click();
      const card = page.locator('.emulator article.item');
      const original = await card.innerText();
      const cost = await page.locator('.emulator .cost').innerText();
      const opener = page.getByRole('button', { name: /Ваал-лаборатория/u });

      await opener.click();
      const dialog = page.getByRole('dialog', { name: 'Ваал-лаборатория' });

      await dialog.getByRole('searchbox').fill('Flesh Poppet');
      assert.equal(await dialog.getByRole('combobox').first().inputValue(), 'The Flesh Poppet');
      const select = dialog.getByRole('combobox').last();

      await select.selectOption({ index: 1 });
      assert.equal(await dialog.locator('article strong').innerText(), await select.inputValue());
      assert.match(await dialog.innerText(), /без траты сфер/u);
      assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1 && element.getBoundingClientRect().right <= innerWidth));
      await dialog.getByRole('button', { name: 'Архитектор' }).click();
      await dialog.getByRole('button', { name: 'Предмет уничтожен' }).click();
      assert.match(await dialog.innerText(), /Предмет потерян/u);
      assert.match(await dialog.innerText(), /сценарий/u);
      assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1 && element.getBoundingClientRect().right <= innerWidth));
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.ok(await opener.evaluate(element => document.activeElement === element));
      assert.equal(await card.innerText(), original);
      assert.equal(await page.locator('.emulator .cost').innerText(), cost);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}
