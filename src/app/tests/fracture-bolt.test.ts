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

const item = 'Item Class: Foci\nRarity: Rare\nSpell Focus\nVoodoo Focus\n--------\nItem Level: 82\n--------\n+1 to Level of all Spell Skills\n+80 to maximum Energy Shield\n25% increased Cast Speed\n54% increased Critical Hit Chance for Spells';

async function paste(page: Page, text: string) {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });
  await dialog.getByRole('textbox').fill(text);
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function fracture(page: Page) {
  const transfer = await page.evaluateHandle(() => {
    const payload = new DataTransfer();

    payload.setData('text/plain', 'Fracturing Orb');

    return payload;
  });

  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

for (const width of [390, 1440]) {
  void test(`fracturing draws one horizontal bolt over the fractured modifier only at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'no-preference' });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await paste(page, item);
      const card = page.locator('.emulator article.item');
      const rows = card.locator('.words ul > li');
      const locked = rows.locator('xpath=self::li[contains(concat(" ",normalize-space(@class)," ")," fractured ")]');
      const bolt = page.locator('[data-fracture-bolt]');

      assert.equal(await rows.count(), 4);
      assert.equal(await bolt.count(), 0);
      const normal = await rows.first().evaluate(element => getComputedStyle(element).color);
      const before = await card.boundingBox();

      await page.evaluate(() => { Math.random = () => 0.1; });
      await fracture(page);
      assert.equal(await locked.count(), 1);
      await bolt.waitFor({ state: 'attached', timeout: 900 });
      assert.equal(await bolt.count(), 1);
      assert.equal(await locked.locator('[data-fracture-bolt]').count(), 1);
      assert.equal(await bolt.getAttribute('aria-hidden'), 'true');
      assert.equal(await bolt.evaluate(element => getComputedStyle(element).pointerEvents), 'none');

      const geometry = await bolt.boundingBox();
      const row = await locked.boundingBox();

      assert.ok(geometry && row);
      assert.ok(geometry.width >= row.width * .55 && geometry.width > geometry.height * 2, 'bolt must span the horizontal modifier, not the whole card');
      assert.ok(geometry.y >= row.y - 8 && geometry.y + geometry.height <= row.y + row.height + 8);
      assert.deepEqual(await card.boundingBox(), before);
      const motion = await bolt.evaluate(element => element.getAnimations({ subtree: true }).map(anim => ({
        iterations: anim.effect?.getTiming().iterations,
        keyframes: anim.effect instanceof KeyframeEffect ? anim.effect.getKeyframes() : [],
      })));

      assert.ok(motion.some(anim => anim.iterations !== Infinity && anim.keyframes.length > 1), 'bolt must animate once');
      const shapes = await bolt.evaluate(element => {
        const svg = element.querySelector('svg');
        const filament = svg?.querySelector('defs path');
        if (!(svg instanceof SVGSVGElement) || !(filament instanceof SVGPathElement))
          return [];

        svg.pauseAnimations();
        const sample = (time: number) => {
          svg.setCurrentTime(time);

          return Array.from({ length: 17 }, (_, index) => {
            const point = filament.getPointAtLength(filament.getTotalLength() * index / 16);

            return [Number(point.x.toFixed(2)), Number(point.y.toFixed(2))];
          });
        };
        const frames = [sample(.027), sample(.105)];
        svg.unpauseAnimations();

        return frames;
      });
      assert.equal(shapes.length, 2);
      assert.notDeepEqual(shapes[0], shapes[1], 'liquid current must change the actual path geometry, not just clip/fade');

      await bolt.waitFor({ state: 'detached', timeout: 3500 });
      assert.equal(await locked.count(), 1);
      assert.notEqual(await locked.evaluate(element => getComputedStyle(element).color), normal, 'static fractured gold must persist');
      await fracture(page);
      assert.equal(await bolt.count(), 0);
      assert.equal(await locked.count(), 1);
      await page.reload();
      await locked.waitFor();
      assert.equal(await bolt.count(), 0);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.equal(await locked.count(), 0);
      assert.equal(await bolt.count(), 0);
      await paste(page, item.replace('+1 to Level of all Spell Skills', '+1 to Level of all Spell Skills (fractured)'));
      await locked.waitFor();
      assert.equal(await bolt.count(), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}

void test('reduced-motion fracture locks the modifier without running the bolt', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    await paste(page, item);
    await fracture(page);
    assert.equal(await page.locator('.emulator article.item li.fractured').count(), 1);
    assert.equal(await page.locator('[data-fracture-bolt]').evaluateAll(elements => elements.flatMap(element => element.getAnimations({ subtree: true })).filter(anim => anim.playState === 'running').length), 0);
  } finally {
    await page.close();
  }
});
