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

const advanced = `Item Class: Foci
Rarity: Rare
Onslaught Barrier
Tonal Focus
--------
Quality: +20% (augmented)
Energy Shield: 78 (augmented)
--------
Requires: Level 26, 33 Int
--------
Sockets: S
--------
Item Level: 35
--------
+1 Suffix Modifier allowed (rune)
--------
{ Fractured Prefix Modifier "Radiating" (Tier: 6) — Energy Shield }
+39(36-41) to maximum Energy Shield
{ Fractured Prefix Modifier "Professor's" (Tier: 2) }
19(18-19)% more Spell Damage
{ Prefix Modifier "Mage's" (Tier: 1) — Caster, Gem }
+1 to Level of all Spell Skills
{ Fractured Suffix Modifier "of Calamity" (Tier: 2) — Caster, Critical }
51(47-53)% increased Critical Hit Chance for Spells
{ Fractured Suffix Modifier "of Expertise" (Tier: 4) — Caster, Speed }
17(16-18)% increased Cast Speed
{ Fractured Suffix Modifier "of Fury" (Tier: 2) — Caster, Critical }
29(25-29)% increased Critical Spell Damage Bonus
{ Suffix Modifier "of the Augur" (Tier: 5) — Attribute }
+17(17-20) to Intelligence
--------
Fractured Item`;

void test('advanced Focus with a fractured Cast Speed cannot spend the conflicting alloy in the workshop', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 }, locale: 'ru-RU', reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    await page.getByRole('button', { name: 'Вставить вещь' }).click();
    const paste = page.getByRole('dialog', { name: 'Вставить вещь' });

    await paste.getByRole('textbox').fill(advanced);
    await paste.getByRole('button', { name: 'В крафт' }).click();
    const card = page.locator('.emulator article.item');
    const state = () => page.evaluate(() => {
      const { item, spent, past, log } = JSON.parse(sessionStorage.getItem('loot-craft-v1')!);

      return { item, spent, past, log };
    });
    const original = await state();
    const cost = await page.locator('.emulator .cost').innerText();

    await page.locator('.emulator .stash .chips button', { hasText: 'Сплавы' }).click();
    const alloy = page.getByRole('button', { name: 'Transcendent Alloy', exact: true });

    await alloy.waitFor();
    assert.equal(await alloy.getAttribute('aria-disabled'), 'true');
    assert.match(await alloy.getAttribute('data-peek-blocked-en') ?? '', /Cast Speed/iu);
    await alloy.click({ force: true });
    await card.click();
    assert.deepEqual(await state(), original);
    assert.equal(await page.locator('.emulator .cost').innerText(), cost);
    assert.equal(await alloy.getAttribute('aria-pressed'), 'false');
    // A blocked button is not a sufficient guard; direct drop must also be atomic.
    const transfer = await page.evaluateHandle(() => {
      const data = new DataTransfer();

      data.setData('text/plain', 'Transcendent Alloy');

      return data;
    });

    await card.dispatchEvent('drop', { dataTransfer: transfer });
    await transfer.dispose();
    assert.deepEqual(await state(), original);
    assert.equal(await page.locator('.emulator .cost').innerText(), cost);
  } finally {
    await page.close();
  }
});
