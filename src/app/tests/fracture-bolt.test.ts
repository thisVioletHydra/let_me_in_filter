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

async function throwOrb(page: Page, name: string) {
  const transfer = await page.evaluateHandle(currency => {
    const payload = new DataTransfer();

    payload.setData('text/plain', currency);

    return payload;
  }, name);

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
      await throwOrb(page, 'Fracturing Orb');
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
        duration: anim.effect?.getTiming().duration,
        keyframes: anim.effect instanceof KeyframeEffect ? anim.effect.getKeyframes() : [],
      })));

      assert.ok(motion.some(anim => anim.iterations !== Infinity && anim.keyframes.length > 1), 'bolt must animate once');
      const strike = motion.find(anim => anim.iterations === 1 && anim.keyframes.length > 1);
      const duration = Number(strike?.duration);
      assert.ok(duration >= 850 && duration <= 950, `liquid lightning should last around 900ms, actually ${duration}ms`);
      const channel = await bolt.locator('svg').evaluate(svg => [...svg.querySelectorAll('animate, animateTransform')].map(animation => ({
        property: animation.getAttribute('attributeName'),
        seconds: (animation as SVGAnimationElement).getSimpleDuration(),
      })));
      assert.ok(channel.some(animation => animation.property === 'd'));
      assert.ok(channel.some(animation => animation.property === 'gradientTransform'));
      assert.ok(channel.every(animation => Math.abs(animation.seconds * 1000 - duration) < 1), 'the shape, moving pulse and noise must be slowed together with the visible strike');
      const shapes = await bolt.evaluate(element => {
        const svg = element.querySelector('svg');
        const filament = svg?.querySelector('defs path');
        if (!(svg instanceof SVGSVGElement) || !(filament instanceof SVGPathElement))
          return [];

        const bounds = svg.viewBox.baseVal;

        svg.pauseAnimations();
        const sample = (time: number) => {
          svg.setCurrentTime(time);

          return Array.from({ length: 65 }, (_, index) => {
            const point = filament.getPointAtLength(filament.getTotalLength() * index / 64);

            return [(point.x - bounds.x) / bounds.width, (point.y - bounds.y) / bounds.height] as const;
          });
        };
        const frames = [sample(.12), sample(.24), sample(.42)];
        svg.unpauseAnimations();

        return frames;
      });
      assert.equal(shapes.length, 3);
      const interiors = shapes.map(frame => frame.filter(([x]) => x >= .15 && x <= .85).map(([, y]) => y));
      assert.ok(interiors.every(frame => frame.length >= 20), 'the current should reach across the center of the row');
      assert.ok(
        interiors.some(frame => frame.filter(y => y >= .15 && y <= .75).length / frame.length >= .33),
        'a lightning strike traverses the modifier interior, not only the lower U-shaped border'
      );
      const profiles = interiors.map(frame => {
        const mean = frame.reduce((sum, y) => sum + y, 0) / frame.length;

        return frame.map(y => Math.round((y - mean) * 100));
      });
      assert.ok(
        profiles.some((profile, index) => index > 0 && JSON.stringify(profile) !== JSON.stringify(profiles[0])),
        'liquid current must deform, not just translate a fixed cord or change its opacity'
      );

      await bolt.waitFor({ state: 'detached', timeout: 3500 });
      assert.equal(await locked.count(), 1);
      assert.notEqual(await locked.evaluate(element => getComputedStyle(element).color), normal, 'static fractured gold must persist');
      await throwOrb(page, 'Exalted Orb');
      assert.equal(await rows.count(), 5, 'a subsequent legal orb must work after the strike');
      assert.equal(await locked.count(), 1);
      assert.equal(await bolt.count(), 0);
      await throwOrb(page, 'Fracturing Orb');
      assert.equal(await bolt.count(), 0);
      assert.equal(await locked.count(), 1);
      await page.reload();
      await locked.waitFor();
      assert.equal(await bolt.count(), 0);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      await rows.nth(4).waitFor({ state: 'detached' });
      assert.equal(await rows.count(), 4);
      assert.equal(await locked.count(), 1);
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
    await throwOrb(page, 'Fracturing Orb');
    assert.equal(await page.locator('.emulator article.item li.fractured').count(), 1);
    assert.equal(await page.locator('[data-fracture-bolt]').evaluateAll(elements => elements.flatMap(element => element.getAnimations({ subtree: true })).filter(anim => anim.playState === 'running').length), 0);
  } finally {
    await page.close();
  }
});
