import type { Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ cacheDir: 'node_modules/.vite-bone-qa', server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

async function focus(page: Page, level: number) {
  await page.goto(server.resolvedUrls!.local[0] + 'crafting');
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });

  await dialog.getByRole('textbox').fill(`Item Class: Foci\nRarity: Rare\nGale Barrier\nVoodoo Focus\n--------\nItem Level: ${level}\n--------\n+1 to Level of all Spell Skills\n18% increased Critical Spell Damage Bonus`);
  await dialog.getByRole('button', { name: 'В крафт' }).click();
}

for (const [level, bone, reason] of [[33, 'Ancient Rib', /40/u], [65, 'Gnawed Rib', /64/u]] as const) {
  void test(`refused ${bone} on ilvl ${level}: no success prediction and no lost omens`, async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
    try {
      await focus(page, level);
      const omens = ['Omen of Dextral Necromancy', 'Omen of Abyssal Echoes'];

      for (const omen of omens)
        await page.getByRole('button', { name: omen, exact: true }).click();

      const supply = page.locator('.resources').getByRole('button', { name: bone, exact: true });
      if (await supply.isDisabled()) {
        assert.match((await supply.getAttribute('title') ?? '') + (await supply.getAttribute('aria-description') ?? '') + (await supply.getAttribute('data-peek-blocked') ?? ''), reason);
      } else {
        await supply.click();
        const preview = await page.locator('.stage .odds').innerText();
        await page.locator('.emulator article.item').press('Enter');
        const refusal = page.locator('.stage .result.bad');

        assert.ok(await refusal.isVisible());
        assert.match(await refusal.innerText(), reason);
        assert.match(preview, reason);
        assert.doesNotMatch(preview, /Кость даст скрытый/u);
      }

      for (const omen of omens)
        assert.equal(await page.getByRole('button', { name: omen, exact: true }).getAttribute('aria-pressed'), 'true');
    } finally {
      await page.close();
    }
  });
}

for (const width of [390, 1440]) {
  void test(`missing currencies are searchable without fake actions at ${width}`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 960 }, reducedMotion: 'reduce' });

    try {
      await focus(page, 33);
      const search = page.getByRole('searchbox', { name: 'Поиск валюты' }).first();
      const card = page.locator('.emulator article.item');
      const original = await card.innerText();

      for (const name of ["Architect's Orb", 'Vaal Cultivation Orb', 'Perfect Flux', 'Altered Collarbone']) {
        await search.fill(name);
        const result = page.locator('button[data-peek=' + JSON.stringify(name) + ']:visible');

        assert.equal(await result.count(), 1, name);
        assert.equal(await result.getAttribute('aria-disabled'), 'true', name);
        assert.match(await result.getAttribute('title') ?? '', /Только справка/u);
      }

      assert.equal(await card.innerText(), original);
    } finally {
      await page.close();
    }
  });
}
