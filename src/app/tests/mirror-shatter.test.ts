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
  void test(`Mirror of Kalandra shatters into radially branching cracks and animated fragments (${width}px)`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'no-preference' });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      await page.getByRole('button', { name: 'Вставить вещь' }).click();
      const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });
      await dialog.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
      await dialog.getByRole('button', { name: 'В крафт' }).click();
      const card = page.locator('.emulator article.item');
      const box = await card.boundingBox();
      const transfer = await page.evaluateHandle(() => {
        const data = new DataTransfer();

        data.setData('text/plain', 'Mirror of Kalandra');

        return data;
      });

      await card.dispatchEvent('drop', { dataTransfer: transfer });
      await transfer.dispose();
      const effect = card.locator('[data-craft-burst="mirrored"]');

      await effect.waitFor({ state: 'attached' });
      assert.equal(await card.getAttribute('data-item-state'), 'mirrored');
      assert.equal(await effect.getAttribute('aria-hidden'), 'true');
      assert.equal(await effect.evaluate(element => getComputedStyle(element).pointerEvents), 'none');

      const structure = await effect.evaluate(root => {
        const rays: { a: { x: number, y: number }, b: { x: number, y: number } }[] = [];
        const geometries = [...root.querySelectorAll('svg path, svg line, svg polyline')];

        for (const path of geometries) {
          if (!(path instanceof SVGGeometryElement))
            continue;

          // Only open lines count towards the radial crack network, never closed panel polygons.
          if (path instanceof SVGPathElement && /z/iu.test(path.getAttribute('d') ?? ''))
            continue;

          const length = path.getTotalLength();
          const a = path.getPointAtLength(0);
          const b = path.getPointAtLength(length);
          const bounds = path.ownerSVGElement?.viewBox.baseVal;

          if (!bounds?.width || !bounds.height || length < 1)
            continue;

          const normalize = (p: DOMPoint) => ({ x: (p.x - bounds.x) / bounds.width, y: (p.y - bounds.y) / bounds.height });

          rays.push({ a: normalize(a), b: normalize(b) });
        }

        const dist = (a: { x: number, y: number }, b: { x: number, y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
        let largestFan = 0;

        for (const center of rays.flatMap(ray => [ray.a, ray.b])) {
          // An impact is inside the glass, not just a seam along the outer edge.
          if (Math.min(center.x, center.y, 1 - center.x, 1 - center.y) < .1)
            continue;

          const directions = new Set<number>();

          for (const ray of rays) {
            const aNear = dist(center, ray.a) < .09;
            const bNear = dist(center, ray.b) < .09;

            if (aNear === bNear || dist(ray.a, ray.b) < .1)
              continue;

            const far = aNear ? ray.b : ray.a;

            directions.add(Math.floor((Math.atan2(far.y - center.y, far.x - center.x) + Math.PI) / (Math.PI / 6)));
          }

          largestFan = Math.max(largestFan, directions.size);
        }

        const animations = root.getAnimations({ subtree: true });
        const animatedFragments = new Set(animations.flatMap(animation => {
          const effect = animation.effect;
          if (!(effect instanceof KeyframeEffect) || !(effect.target instanceof Element))
            return [];

          const moving = effect.getKeyframes().some(frame => frame.transform || frame.translate || frame.rotate || frame.scale || frame.clipPath);

          return moving && effect.getTiming().iterations !== Infinity ? [effect.target] : [];
        })).size;

        return { largestFan, animatedFragments };
      });

      assert.ok(structure.largestFan >= 5, `expected radial crack branches spreading from an interior impact, actual ${JSON.stringify(structure)}`);
      assert.ok(structure.animatedFragments >= 5, `more than two moving glass panels expected, actual ${JSON.stringify(structure)}`);
      assert.deepEqual(await card.boundingBox(), box);
      await effect.waitFor({ state: 'detached', timeout: 3500 });
      assert.equal(await card.getAttribute('data-item-state'), 'mirrored');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.reload();
      await card.waitFor();
      assert.equal(await card.getAttribute('data-item-state'), 'mirrored');
      assert.equal(await effect.count(), 0);
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      assert.equal(await card.getAttribute('data-item-state'), null);
      assert.equal(await effect.count(), 0);
    } finally {
      await page.close();
    }
  });
}

void test('reduced motion retains the mirrored state without animating a shatter', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const card = page.locator('.emulator article.item');

    await card.waitFor();
    const transfer = await page.evaluateHandle(() => {
      const data = new DataTransfer();

      data.setData('text/plain', 'Mirror of Kalandra');

      return data;
    });

    await card.dispatchEvent('drop', { dataTransfer: transfer });
    await transfer.dispose();
    assert.equal(await card.getAttribute('data-item-state'), 'mirrored');
    assert.equal(await card.locator('[data-craft-burst="mirrored"]').evaluateAll(elements => elements.flatMap(element => element.getAnimations({ subtree: true })).filter(animation => animation.playState === 'running').length), 0);
  } finally {
    await page.close();
  }
});
