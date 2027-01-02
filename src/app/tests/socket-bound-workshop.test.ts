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
  void test(`socket seal is explicit, persists across refresh, and does not consume currency on refusal at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, hasTouch: width === 390 });
    page.setDefaultTimeout(30000);
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const picker = page.getByRole('dialog', { name: 'Вставить вещь' });

      await picker.getByRole('textbox').fill(`Item Class: Body Armours
Rarity: Rare
Test armour
Rusted Cuirass
--------
Item Level: 82
--------
250% of Melee Physical Damage taken reflected to Attacker (rune)
16% increased Armour, Evasion and Energy Shield (rune)`);
      await picker.getByRole('button', { name: 'В крафт' }).click();
      await picker.waitFor({ state: 'hidden' });
      const workshop = page.locator('.emulator');
      const sockets = workshop.getByRole('group', { name: 'Гнёзда' });
      const legacy = sockets.getByRole('button', { name: /Legacy of Bramblejack/u });

      async function checkSeal() {
        await legacy.waitFor();
        const labels = [await legacy.getAttribute('aria-label'), await legacy.getAttribute('title'), await legacy.innerText()].join(' ');

        assert.match(labels, /Socket.bound|запечат|не замен|навсегда|привязан|закрепл/iu);
      }

      await checkSeal();
      await page.reload();
      await checkSeal();
      const historyCount = async () => Number(await workshop.getByRole('button', { name: /^История /u }).locator('b').innerText());
      const before = await historyCount();

      await workshop.getByRole('searchbox', { name: 'Поиск валюты' }).fill('Glacial Rune');
      await workshop.locator('button[data-peek="Glacial Rune"]:visible').first().click();
      await legacy.click({ force: true });
      assert.equal(await historyCount(), before);
      await legacy.waitFor();
      const ordinary = sockets.getByRole('button', { name: 'Iron Rune', exact: true });

      // The attempted action may release the currency; explicitly reacquire it.
      const currency = workshop.locator('button[data-peek="Glacial Rune"]:visible').first();

      if (await currency.getAttribute('aria-pressed') !== 'true')
        await currency.click();

      await ordinary.click();
      await sockets.getByRole('button', { name: 'Glacial Rune', exact: true }).waitFor();
      assert.equal(await historyCount(), before + 1);
      await workshop.getByRole('button', { name: 'Шаг назад' }).click();
      await ordinary.waitFor();
      await checkSeal();
      assert.equal(await historyCount(), before);
    } finally {
      await page.close();
    }
  });
}
