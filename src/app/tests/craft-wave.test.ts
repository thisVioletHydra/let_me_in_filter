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

async function drop(page: Page, name: string) {
  const transfer = await page.evaluateHandle(title => {
    const payload = new DataTransfer();

    payload.setData('text/plain', title);

    return payload;
  }, name);
  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

for (const [action, state] of [['Vaal Orb', 'corrupted'], ['Divine Orb', 'sanctified']] as const) {
  for (const width of [390, 1440]) {
    void test('successful ' + action + ' uses its own shape without blocking the item at ' + width, async () => {
      const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'no-preference' });
      try {
        // Deterministic Vaal and sanctification outcomes.
        await page.addInitScript(() => { Math.random = () => .9; });
        await page.goto(server.resolvedUrls!.local[0] + 'crafting');
        const card = page.locator('.emulator article.item');
        await card.waitFor();
        await page.evaluate(() => document.fonts.ready);
        const normalBorder = await card.evaluate(node => getComputedStyle(node).borderColor);
        if (state === 'corrupted')
          await drop(page, 'Orb of Transmutation');

        if (state === 'sanctified') {
          await drop(page, 'Orb of Alchemy');
          await page.getByRole('button', { name: 'Omen of Sanctification', exact: true }).click();
        }

        const box = await card.boundingBox();
        await drop(page, action);
        assert.equal(await card.getAttribute('data-item-state'), state);
        const effect = card.locator('[data-craft-burst], [data-craft-effect]');
        await effect.waitFor({ state: 'attached' });
        const measured = await effect.evaluate(node => {
          const records: { name: string, linear: boolean, dx: number, dy: number, width: number, height: number, pointer: string }[] = [];

          for (const animation of node.getAnimations({ subtree: true })) {
            if (!(animation.effect instanceof KeyframeEffect) || !(animation.effect.target instanceof Element))
              continue;

            const target = animation.effect.target;
            const duration = animation.effect.getComputedTiming().activeDuration;
            if (!Number.isFinite(duration) || Number(duration) <= 0)
              continue;

            animation.pause();
            // Read the actual visual transform at 10% and 90% independent of the animation name.
            const sample = (fraction: number) => {
              animation.currentTime = Number(animation.effect!.getTiming().delay) + Number(duration) * fraction;
              const style = getComputedStyle(target, (animation.effect as KeyframeEffect).pseudoElement ?? null);
              const matrix = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
              const box = target.getBoundingClientRect();

              return { x: matrix.m41, y: matrix.m42, cx: box.x + box.width / 2, cy: box.y + box.height / 2, width: box.width, height: box.height, style };
            };
            const first = sample(.1);
            const last = sample(.9);
            const linear = /linear-gradient/iu.test(last.style.backgroundImage + last.style.maskImage);
            records.push({ name: animation instanceof CSSAnimation ? animation.animationName : '', linear, dx: (animation.effect as KeyframeEffect).pseudoElement ? last.x - first.x : last.cx - first.cx, dy: (animation.effect as KeyframeEffect).pseudoElement ? last.y - first.y : last.cy - first.cy, width: last.width, height: last.height, pointer: last.style.pointerEvents });
            animation.play();
          }

          return records;
        });
        const glint = measured.find(record => record.linear && Math.abs(record.dx) > 20 && Math.abs(record.dy) > 10 && Math.max(record.width, record.height) >= 80);
        if (state === 'sanctified') {
          assert.ok(glint, 'expected broad diagonal light, not a radial puff: ' + JSON.stringify(measured));
          assert.equal(glint.pointer, 'none');
        } else {
          assert.equal(glint, undefined, 'corruption must spread from a point instead of reusing the holy diagonal sweep');
          const growingCracks = await effect.evaluate(node => {
            const shapes = [...node.querySelectorAll('svg path, svg polyline, svg line')];
            const animations = node.getAnimations({ subtree: true });

            // Multiple connected pieces and time-varying visibility/geometry; do not accept a
            // static branching silhouette or the old diagonal path simply recoloured in red.
            const branches = shapes.length >= 3 || shapes.some(shape => (shape.getAttribute('d')?.match(/[Mm]/gu)?.length ?? 0) >= 3);
            const grows = animations.some(animation => {
              if (!(animation.effect instanceof KeyframeEffect) || !(animation.effect.target instanceof Element))
                return false;

              const target = animation.effect.target;
              if (!shapes.some(shape => target === shape || target.contains(shape)))
                return false;

              const frames = animation.effect.getKeyframes();

              return ['strokeDashoffset', 'strokeDasharray', 'clipPath', 'maskSize', 'scale', 'transform'].some(key => new Set(frames.map(frame => frame[key as keyof typeof frame])).size > 1);
            });

            return branches && grows;
          });

          assert.ok(growingCracks, 'corruption must visibly reveal its branching crack network over time');
          assert.equal(await effect.evaluate(node => getComputedStyle(node).pointerEvents), 'none');
        }

        if (state === 'sanctified')
          assert.ok(measured.every(record => !/puff|cloud/iu.test(record.name)), 'no old puff animation on sanctification');

        const during = await card.boundingBox();
        if (state === 'corrupted')
          assert.deepEqual(during, box);

        await effect.waitFor({ state: 'detached', timeout: 3500 });
        // Sanctification can change the actual stat lines and card height. The visual
        // effect itself must not change the geometry of the already-modified item.
        assert.deepEqual(await card.boundingBox(), during);
        assert.equal(await card.getAttribute('data-item-state'), state);
        assert.notEqual(await card.evaluate(node => getComputedStyle(node).borderColor), normalBorder);
        await drop(page, action);
        assert.equal(await effect.count(), 0, 'invalid repeat must not replay effect');
        await page.getByRole('button', { name: 'Шаг назад' }).click();
        assert.equal(await card.getAttribute('data-item-state'), null);
        assert.equal(await effect.count(), 0);
      } finally {
        await page.close();
      }
    });
  }
}
