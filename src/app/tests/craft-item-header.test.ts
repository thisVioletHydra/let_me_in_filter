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
  for (const state of ['normal', 'rare', 'corrupted']) {
    test(`compact item header keeps actual metadata and no revision at ${width}px (${state})`, async () => {
      const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU', reducedMotion: 'reduce' });

      try {
        await page.goto(server.resolvedUrls!.local[0] + 'crafting');
        await page.getByRole('button', { name: 'Вставить вещь' }).click();
        const paste = page.getByRole('dialog', { name: 'Вставить вещь' });
        const normal = state === 'normal';
        const name = 'Doom Ward of the Forgotten Wraeclast Colosseum';
        const rarity = normal ? 'Normal' : 'Rare';
        const lines = ['Item Class: Body Armours', 'Rarity: ' + rarity, ...normal ? [] : [name], 'Colosseum Plate', '--------', 'Quality: +20% (augmented)', '--------', 'Item Level: 81', '--------', 'Cannot be Light Stunned (implicit)', ...normal ? [] : ['--------', '+34% to Fire Resistance'], ...state === 'corrupted' ? ['--------', 'Corrupted'] : []];

        await paste.getByRole('textbox').fill(lines.join('\n'));
        await paste.getByRole('button', { name: 'В крафт' }).click();
        await paste.waitFor({ state: 'hidden' });
        const card = page.locator('.emulator article.item');
        const heading = card.getByRole('heading', { name: 'Colosseum Plate', exact: true });
        await heading.waitFor();
        const text = await card.innerText();
        assert.match(text, normal ? /Обычный/u : /Редкий/u);
        assert.match(text, /Armour\s+\d+/u);
        assert.match(text, /Cannot be Light Stunned/u);

        if (normal === false)
          assert.match(text, /34% to Fire Resistance/u);

        if (state === 'corrupted')
          assert.match(text, /Оскверн|Corrupted/iu);

        assert.ok(await page.getByRole('link', { name: /База крафта/u }).isVisible(), 'global revision remains available');
        const level = /(?:ILVL|Item Level)\s*81/giu;
        assert.equal([...text.matchAll(level)].length, 1, 'item level must not be repeated');
        assert.doesNotMatch(text, /\bREV\b/u, 'revision is not an item property');
        const quality = card.getByText(/^(?:Quality|Качество|Q)\s*[:·]?\s*\+?20\s*%(?:\s*\/\s*\d+\s*%)?$|^\+20\s*%$/iu).filter({ visible: true });
        assert.equal(await quality.count(), 1, 'quality must be readable exactly once');
        const qualityBox = await quality.boundingBox();
        const cardBox = await card.boundingBox();
        const titleBox = await heading.boundingBox();
        assert.ok(qualityBox && cardBox && titleBox);
        assert.ok(qualityBox.x >= cardBox.x + cardBox.width / 2, 'quality belongs in the upper right');
        assert.ok(qualityBox.y < titleBox.y + 2, 'quality belongs at header level');
        const levelBox = await card.getByText(level).filter({ visible: true }).boundingBox();

        assert.ok(levelBox);
        assert.ok(levelBox.x + levelBox.width <= qualityBox.x + 1, 'badges must not overlap');
        assert.ok(await card.evaluate(element => element.scrollWidth <= element.clientWidth + 2), 'long title must not cause horizontal overflow');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      } finally {
        await page.close();
      }
    });
  }
}
