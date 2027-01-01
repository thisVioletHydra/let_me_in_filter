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

async function paste(page: Page) {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });
  await dialog.getByRole('textbox').fill('Item Class: Gloves\nRarity: Rare\nDoom Touch\nOpulent Gloves\n--------\nItem Level: 81\n--------\n+34 to Dexterity');
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function apply(page: Page, action: string) {
  const transfer = await page.evaluateHandle(name => {
    const payload = new DataTransfer();

    payload.setData('text/plain', name);

    return payload;
  }, action);
  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

void test('sanctified, corrupted and mirrored flashes have distinct paths rather than only different colors', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });
  try {
    await page.addInitScript(() => { Math.random = () => 0.9; });
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const card = page.locator('.emulator article.item');
    const signatures = new Set<string>();
    const borders = new Set<string>();
    const durations: Record<string, number> = {};

    for (const [state, action] of [['sanctified', 'Divine Orb'], ['corrupted', 'Vaal Orb'], ['mirrored', 'Mirror of Kalandra']] as const) {
      await paste(page);
      if (state === 'sanctified')
        await page.getByRole('button', { name: 'Omen of Sanctification', exact: true }).click();

      await apply(page, action);
      const effect = page.locator(`[data-craft-burst="${state}"]`);

      await effect.waitFor();
      assert.equal(await effect.getAttribute('aria-hidden'), 'true');
      assert.equal(await effect.evaluate(element => getComputedStyle(element).pointerEvents), 'none');
      const visual = await effect.evaluate(element => {
        const geometryKeys = ['transform', 'translate', 'rotate', 'scale', 'clipPath', 'offsetPath', 'offsetDistance', 'top', 'left', 'bottom', 'right', 'width', 'height', 'strokeDashoffset', 'strokeDasharray', 'opacity'];
        const animations = element.getAnimations({ subtree: true }).map(animation => {
          const anim = animation.effect;

          return {
            duration: Number(anim?.getComputedTiming().endTime ?? 0),
            path: anim instanceof KeyframeEffect ? anim.getKeyframes().map(frame => Object.fromEntries(Object.entries(frame).filter(([key]) => geometryKeys.includes(key)))) : [],
          };
        });

        return { duration: Math.max(...animations.map(anim => anim.duration), 0), path: animations.map(anim => anim.path) };
      });

      assert.ok(visual.duration > 0 && visual.path.some(path => path.length > 1), state);
      signatures.add(JSON.stringify(visual.path));
      durations[state] = visual.duration;
      await effect.waitFor({ state: 'detached', timeout: 3500 });
      assert.equal(await card.getAttribute('data-item-state'), state);
      borders.add(await card.evaluate(element => getComputedStyle(element).borderColor));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }

    assert.equal(borders.size, 3, 'lasting frame remains distinctive');
    assert.equal(signatures.size, 3, 'the three effects must not share the same geometry and trajectory with a color swap');
    assert.ok(durations.sanctified! < 1060, 'holy glint must be shortened from 1.06 seconds');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await paste(page);
    await apply(page, 'Vaal Orb');
    assert.equal(await card.getAttribute('data-item-state'), 'corrupted');
    assert.equal(await page.locator('[data-craft-burst]').evaluateAll(elements => elements.flatMap(element => element.getAnimations({ subtree: true })).filter(anim => anim.playState === 'running').length), 0);
  } finally {
    await page.close();
  }
});
