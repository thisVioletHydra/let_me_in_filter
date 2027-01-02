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

for (const width of [390, 1440]) {
  void test(`remove is distinct from discard; empty crafting survives reload and can resume at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 } });
    page.setDefaultTimeout(30000);
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      const workshop = page.locator('.emulator');
      const card = workshop.locator('article.item');
      const progress = workshop.getByRole('button', { name: /^История /u });
      const picker = page.getByRole('dialog', { name: 'Вставить вещь' });

      async function paste() {
        await page.getByRole('button', { name: 'Вставить вещь' }).click();
        await picker.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
        await picker.getByRole('button', { name: 'В крафт' }).click();
        await picker.waitFor({ state: 'hidden' });
        assert.match(await card.innerText(), /Opulent Gloves/u);
        assert.match(await card.innerText(), /34/u);
      }

      await paste();
      const discard = workshop.getByRole('button', { name: 'Выбросить', exact: true });
      await discard.click();
      assert.match(await card.innerText(), /Opulent Gloves/u);

      await paste();
      const clear = workshop.getByRole('button', { name: /^(?:Удалить(?: предмет| вещь)?|Очистить(?: верстак| мастерскую)?)$/iu });

      await clear.waitFor();
      assert.notEqual(await clear.evaluate(element => element.outerHTML), await discard.evaluate(element => element.outerHTML));
      await clear.click();

      async function empty() {
        const text = await workshop.innerText();

        assert.doesNotMatch(text, /Opulent Gloves|Doom Touch/u);
        assert.match(text, /выбери|выберите|нет предмета|пуст|ничего не выбрано/iu);
        assert.equal(await workshop.locator('article.item .halo, article.item [role=group][aria-label="Гнёзда"]').count(), 0);
        assert.equal(await progress.count(), 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      }

      await empty();
      const transfer = await page.evaluateHandle(() => {
        const payload = new DataTransfer();

        payload.setData('text/plain', 'Orb of Alchemy');

        return payload;
      });
      // A renderer can remove the article completely or keep an inert placeholder.
      if (await card.count())
        await card.dispatchEvent('drop', { dataTransfer: transfer });

      await transfer.dispose();
      await empty();
      await page.reload();
      await workshop.waitFor();
      await empty();
      await paste();

      await clear.click();
      await empty();
      const base = workshop.locator('.base .open');

      await base.click();
      const bases = page.getByRole('dialog', { name: 'Выбор базы' });
      await bases.getByRole('searchbox').fill('Stocky Mitts');
      await bases.locator('button[data-base]').filter({ hasText: 'Stocky Mitts' }).first().click();
      assert.match(await card.innerText(), /Stocky Mitts/u);
      assert.match(await progress.innerText(), /0$/u);
    } finally {
      await page.close();
    }
  });
}
