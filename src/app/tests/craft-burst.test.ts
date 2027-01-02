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

async function paste(page: Page, flag = '', rare = true) {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });
  await dialog.getByRole('textbox').fill(['Item Class: Gloves', 'Rarity: ' + (rare ? 'Rare' : 'Normal'), ...rare ? ['Doom Touch'] : [], 'Opulent Gloves', '--------', 'Item Level: 81', ...rare ? ['--------', '+34 to Dexterity'] : [], ...flag ? ['--------', flag] : []].join('\n'));
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function drop(page: Page, name: string, target = '.emulator article.item') {
  const transfer = await page.evaluateHandle(title => {
    const payload = new DataTransfer();

    payload.setData('text/plain', title);

    return payload;
  }, name);

  await page.locator(target).dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

const eventSelector = '[data-craft-burst], [data-craft-effect]';

for (const width of [390, 1440]) {
  void test(`actual crafting state changes trigger a fleeting interactive-safe effect (${width}px)`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'no-preference' });
    page.setDefaultTimeout(30000);
    try {
      await page.addInitScript(() => { Math.random = () => 0.9; });
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      const card = page.locator('.emulator article.item');
      const effects = page.locator(eventSelector);

      async function noEffect() {
        assert.equal(await effects.count(), 0, 'effect must not replay for a preexisting state');
      }

      for (const [action, state] of [['Vaal Orb', 'corrupted'], ['Mirror of Kalandra', 'mirrored'], ['Divine Orb', 'sanctified']] as const) {
        await paste(page);
        await noEffect();
        if (state === 'sanctified')
          await page.getByRole('button', { name: 'Omen of Sanctification', exact: true }).click();

        const oldBox = await card.boundingBox();

        // Capture the effect when it is mounted. Its short lifetime must not race the test runner.
        await page.evaluate((selector) => {
          const capture = new MutationObserver(() => {
            const node = document.querySelector(selector);
            if (node) {
              document.body.dataset.burstPointer = getComputedStyle(node).pointerEvents;
              document.body.dataset.burstHidden = node.getAttribute('aria-hidden') ?? '';
              capture.disconnect();
            }
          });
          delete document.body.dataset.burstPointer;
          delete document.body.dataset.burstHidden;
          capture.observe(document.body, { childList: true, subtree: true });
        }, `[data-craft-burst="${state}"], [data-craft-effect="${state}"]`);
        await drop(page, action);
        assert.equal(await card.getAttribute('data-item-state'), state);
        const effect = page.locator(`[data-craft-burst="${state}"], [data-craft-effect="${state}"]`);

        await page.waitForFunction(() => document.body.dataset.burstPointer !== undefined, null, { timeout: 1500 });
        assert.equal(await page.locator('body').getAttribute('data-burst-hidden'), 'true');
        assert.equal(await page.locator('body').getAttribute('data-burst-pointer'), 'none');
        assert.deepEqual(await card.boundingBox(), oldBox, 'effect should not change item geometry');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await effect.waitFor({ state: 'detached', timeout: 3500 });
        assert.equal(await card.getAttribute('data-item-state'), state);

        await page.reload();
        await card.waitFor();
        await noEffect();
        assert.equal(await card.getAttribute('data-item-state'), state);
        await drop(page, 'Orb of Transmutation'); // blocked by terminal state
        await noEffect();
        await page.getByRole('button', { name: 'Шаг назад' }).click();
        await noEffect();
        assert.equal(await card.getAttribute('data-item-state'), null);
      }
      // The simulator must remain quiet for normal currency and already altered imports.

      await paste(page, 'Corrupted');
      await noEffect();
      await paste(page, '', false);
      await drop(page, 'Orb of Transmutation');
      await noEffect();
    } finally {
      await page.close();
    }
  });
}

void test('reduced motion suppresses animated crafting bursts without suppressing the state', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    await paste(page);
    await drop(page, 'Vaal Orb');
    assert.equal(await page.locator('.emulator article.item').getAttribute('data-item-state'), 'corrupted');
    assert.equal(await page.locator(eventSelector).evaluateAll(elements => elements.flatMap(element => element.getAnimations({ subtree: true })).filter(anim => anim.playState === 'running').length), 0);
  } finally {
    await page.close();
  }
});
