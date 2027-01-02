import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

// The window of the Well of Souls: no piece of text lies on another, nothing shows through it, and after
// a reload it stands where it stood.
const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

const sizes = [{ width: 1728, height: 950 }, { width: 1190, height: 620 }, { width: 390, height: 844 }];

for (const viewport of sizes) {
  nodeTest(`the choice after a bone has nothing overlapping at ${viewport.width}`, async () => {
    const page = await browser.newPage({ viewport });
    await page.goto(`${server.resolvedUrls!.local[0]}crafting`);
    await page.locator('.emulator .item').waitFor();
    const use = async (name: string) => {
      await page.locator(`.emulator button[data-peek="${name}"]`).first().click();
      await page.locator('.emulator .item').click({ position: { x: 20, y: 20 } });
    };
    await use('Orb of Alchemy');
    await use('Orb of Annulment');
    await use('Preserved Collarbone');
    await page.locator('.emulator .item button.hidden-mod').click();
    await page.locator('.reveal .option').first().waitFor();

    const found = await page.evaluate(() => {
      const clashes: string[] = [];

      for (const option of document.querySelectorAll('.reveal .option')) {
        const boxes: { text: string, box: DOMRect }[] = [];
        const walker = document.createTreeWalker(option, NodeFilter.SHOW_TEXT);

        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          boxes.push(...[...range.getClientRects()].filter(box => box.width > 0).map(box => ({ text: node.textContent!.trim(), box })));
        }

        const edge = option.getBoundingClientRect();

        for (const [index, one] of boxes.entries()) {
          if (one.box.right > edge.right + 1 || one.box.left < edge.left - 1)
            clashes.push(`out: ${one.text}`);

          for (const two of boxes.slice(index + 1)) {
            const across = Math.min(one.box.right, two.box.right) - Math.max(one.box.left, two.box.left);
            const down = Math.min(one.box.bottom, two.box.bottom) - Math.max(one.box.top, two.box.top);
            if (across > 1 && down > 3)
              clashes.push(`${one.text} | ${two.text}`);
          }
        }
      }

      return { clashes, background: getComputedStyle(document.querySelector('.reveal .window')!).backgroundColor };
    });
    assert.deepEqual(found.clashes, []);
    assert.doesNotMatch(found.background, /rgba|transparent|\//u);

    // Where the window stands against the card: the hole lies on the card, the window keeps to its side.
    const spot = () => page.evaluate(() => {
      const [card, shade, win] = ['.emulator .item', '.reveal .shade', '.reveal .window'].map(part => document.querySelector(part)!.getBoundingClientRect());

      return {
        lit: Math.abs(card!.top - shade!.top) < 2 && Math.abs(card!.left - shade!.left) < 2,
        inSight: card!.top > -2 && card!.top < window.innerHeight / 2,
        beside: window.innerWidth <= 760 || win!.left >= card!.right || win!.right <= card!.left,
        options: [...document.querySelectorAll('.reveal .en')].map(line => line.textContent),
      };
    });
    await page.waitForTimeout(500);
    const before = await spot();
    assert.deepEqual([before.lit, before.inSight, before.beside], [true, true, true]);
    await page.reload();
    await page.locator('.reveal .option').first().waitFor();
    await page.waitForTimeout(1500);
    assert.deepEqual(await spot(), before);
    await page.close();
  });
}

nodeTest('other choices keep the window still and cost nothing; a line can be removed by the right button', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 } });
  await page.goto(`${server.resolvedUrls!.local[0]}crafting`);
  await page.locator('.emulator .item').waitFor();
  const use = async (name: string) => {
    await page.locator(`.emulator button[data-peek="${name}"]`).first().click();
    await page.locator('.emulator .item').click({ position: { x: 20, y: 20 } });
  };
  await use('Orb of Alchemy');
  await use('Orb of Annulment');
  await use('Preserved Collarbone');
  await page.locator('.emulator .item button.hidden-mod').click();
  const window_ = page.locator('.reveal .window');
  await window_.waitFor();
  const size = async () => Math.round((await window_.boundingBox())!.height);
  const spent = () => page.locator('.emulator .actions').textContent();
  await page.waitForTimeout(600);
  const height = await size();
  const bill = await spent();
  const seen = new Set<string>();

  for (let index = 0; index < 8; index++) {
    await page.keyboard.press('KeyR');
    seen.add((await page.locator('.reveal .en').allTextContents()).join());
  }

  assert.ok(seen.size > 1);
  assert.deepEqual([await size(), await spent()], [height, bill]);
  await window_.getByRole('button', { name: 'Что может выпасть' }).click();
  assert.ok(await page.locator('.reveal .all li').count() > 3);
  assert.equal(await size(), height);
  await page.locator('.reveal').getByRole('button', { name: 'Шаг назад' }).click();
  await window_.waitFor({ state: 'detached' });
  await page.locator('.emulator .item button.hidden-mod').waitFor();

  const rows = page.locator('.emulator .item li');
  const count = await rows.count();
  await rows.filter({ hasNot: page.locator('button.hidden-mod') }).first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Удалить строку' }).click();
  await page.waitForTimeout(500);
  assert.equal(await rows.count(), count - 1);
  await page.locator('.emulator .actions button', { hasText: 'Шаг назад' }).click();
  await page.waitForTimeout(500);
  assert.equal(await rows.count(), count);
  await page.close();
});
