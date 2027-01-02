import type { Locator, Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import sharp from 'sharp';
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

async function paste(page: Page, flag = '') {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });
  await dialog.getByRole('textbox').fill(['Item Class: Gloves', 'Rarity: Rare', 'Doom Touch', 'Opulent Gloves', '--------', 'Item Level: 81', '--------', '+34 to Dexterity', ...flag ? ['--------', flag] : []].join('\n'));
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

// A computed style can already describe the next frame while Chromium is still
// handing screenshots of the previous one back to CDP. Synchronize with the
// actual painted border (no prescribed palette), not an arbitrary number of RAFs.
async function paintedCard(card: Locator): Promise<Buffer> {
  await card.scrollIntoViewIfNeeded();
  const expected = await card.evaluate(element => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = getComputedStyle(element).borderTopColor;
    ctx.fillRect(0, 0, 1, 1);

    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  });
  const alpha = expected[3]! / 255;
  const deadline = Date.now() + 5000;

  do {
    await card.evaluate(async () => {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    const shot = await card.screenshot({ animations: 'disabled' });
    const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let matching = 0;
    let samples = 0;

    // Sample the middle of both horizontal borders, including either adjacent
    // row for fractional layout coordinates. Ignore ornamental corners.
    for (const y of [0, 1, info.height - 2, info.height - 1]) {
      for (let x = Math.floor(info.width / 4); x < info.width * 3 / 4; x++) {
        samples++;
        const offset = (y * info.width + x) * info.channels;
        const visible = expected.slice(0, 3).every((channel, index) => {
          const pixel = data[offset + index]!;

          // Translucent ordinary borders are composited against the blueprint.
          return pixel >= alpha * channel - 12 && pixel <= alpha * channel + (1 - alpha) * 255 + 12;
        });
        if (visible)
          matching++;
      }
    }

    if (matching / samples > 0.1)
      return shot;
  } while (Date.now() < deadline);

  assert.fail(`The computed border rgba(${expected.join(',')}) never appeared in a screenshot of the card`);
}

// Sample the illuminated outer edge rather than the text in the centre. The specific
// SVG, class names, animation technique and palette are deliberately not prescribed.
async function edge(card: Locator): Promise<Buffer> {
  const shot = await paintedCard(card);
  const { data, info } = await sharp(shot).removeAlpha().resize(256, 192, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const bytes: number[] = [];

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const innerColumn = x > 5 && x < info.width - 6;
      if (innerColumn && y > 3 && y < info.height - 4)
        continue;

      const i = (y * info.width + x) * info.channels;
      bytes.push(data[i]!, data[i + 1]!, data[i + 2]!);
    }
  }

  return Buffer.from(bytes);
}

function different(a: Buffer, b: Buffer) {
  let changed = 0;

  for (let index = 0; index < a.length; index += 3) {
    if (Math.max(...[0, 1, 2].map(k => Math.abs(a[index + k]! - b[index + k]!))) > 12)
      changed++;
  }

  return changed / (a.length / 3);
}

async function applyDrop(page: Page, name: string) {
  const transfer = await page.evaluateHandle((title) => {
    const payload = new DataTransfer();
    payload.setData('text/plain', title);

    return payload;
  }, name);
  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

for (const width of [390, 1440]) {
  void test('four altered item frames differ from normal and each other at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, reducedMotion: 'reduce' });
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      const card = page.locator('.emulator article.item');
      const previous: [string, Buffer][] = [];
      const borders = new Set<string>();

      for (const [state, label] of [['', /Opulent Gloves/iu], ['Corrupted', /оскверн|порч|corrupt/iu], ['Mirrored', /зеркаль|mirror/iu], ['Sanctified', /освящ|sanctif/iu]] as const) {
        await paste(page, state);
        await page.reload();
        await card.waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.match(await card.innerText(), label);
        assert.match(await card.innerText(), /34/u);
        if (state === 'Mirrored')
          assert.doesNotMatch(await card.innerText(), /уничтожен|destroyed/iu);

        const border = await card.evaluate(element => getComputedStyle(element).borderColor);
        assert.ok(!borders.has(border), `duplicate border color for ${state}`);
        borders.add(border);
        const pixels = await edge(card);

        for (const [other, prior] of previous)
          assert.ok(different(prior, pixels) > 0.025, (state || 'ordinary') + ' frame looks the same as ' + (other || 'ordinary'));

        previous.push([state, pixels]);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        assert.equal(await card.evaluate(element => element.getAnimations({ subtree: true }).filter(anim => anim.playState === 'running' && anim.effect?.getTiming().iterations === Infinity).length), 0, 'respect reduced motion');
      }
    } finally {
      await page.close();
    }
  });
}

void test('unsupported Chance refuses without changing the item; a legacy destroyed save still restores and undoes', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting');
    const card = page.locator('.emulator article.item');
    await card.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const normal = await edge(card);
    const ordinaryClass = await card.getAttribute('class');
    const ordinaryIcons = await card.locator('svg').count();
    await page.evaluate(() => { Math.random = () => 0.9; });
    await applyDrop(page, 'Orb of Chance');
    await page.locator('.result.bad').filter({ hasText: 'Orb of Chance' }).waitFor();
    assert.equal(await card.getAttribute('data-item-state'), null);
    // Historical versions persisted destroyed Chance results. The visual state and
    // undo remain supported without inventing a production destruction chance.
    await page.evaluate(() => {
      const craft = JSON.parse(sessionStorage.getItem('loot-craft-v1')!);
      craft.past = [{ ...craft, past: undefined }];
      craft.item = { ...craft.item, destroyed: true };
      craft.message = '';
      craft.ok = true;
      sessionStorage.setItem('loot-craft-v1', JSON.stringify(craft));
    });
    await page.reload();
    await card.waitFor();
    assert.match(await card.innerText(), /уничтожен|destroyed/iu);
    assert.ok(different(normal, await edge(card)) > 0.025, 'destroyed frame looks ordinary');
    await page.getByRole('button', { name: /Шаг назад/u }).click();
    assert.doesNotMatch(await card.innerText(), /уничтожен|destroyed/iu);
    assert.equal(await card.getAttribute('class'), ordinaryClass, 'undo should restore ordinary card classes');
    assert.equal(await card.locator('svg').count(), ordinaryIcons, 'undo should remove the state icon and ornament');
  } finally {
    await page.close();
  }
});
