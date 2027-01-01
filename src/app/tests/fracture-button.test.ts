import type { Locator, Page } from 'playwright-core';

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

const reason = /уже[^.\n]*(?:расколот|фрактур)|already[^.\n]*fractur/iu;
const sample = 'Item Class: Foci\nRarity: Rare\nSpell Focus\nVoodoo Focus\n--------\nItem Level: 82\n--------\n+1 to Level of all Spell Skills\n+90 to maximum Energy Shield\n92% increased Energy Shield\n25% increased Cast Speed\n54% increased Critical Hit Chance for Spells';

async function start(page: Page) {
  await page.getByRole('button', { name: 'Вставить вещь' }).click();
  const dialog = page.getByRole('dialog', { name: 'Вставить вещь' });
  await dialog.getByRole('textbox').fill(sample);
  await dialog.getByRole('button', { name: 'В крафт' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function orb(page: Page, name: string) {
  await page.getByRole('searchbox', { name: 'Поиск валюты' }).first().fill(name);

  return page.locator('button[data-peek="' + name + '"]:visible').first();
}

async function drop(page: Page, name = 'Fracturing Orb') {
  const transfer = await page.evaluateHandle(name => {
    const payload = new DataTransfer();

    payload.setData('text/plain', name);

    return payload;
  }, name);
  await page.locator('.emulator article.item').dispatchEvent('drop', { dataTransfer: transfer });
  await transfer.dispose();
}

async function blocked(button: Locator) {
  return await button.evaluate(node => node.getAttribute('aria-disabled') === 'true' || (node as HTMLButtonElement).disabled);
}

async function color(button: Locator) {
  return await button.evaluate(node => {
    const buttonStyle = getComputedStyle(node);
    const icon = node.querySelector('img');
    const imageStyle = icon ? getComputedStyle(icon) : buttonStyle;

    return [buttonStyle.opacity, buttonStyle.filter, buttonStyle.backgroundColor, imageStyle.opacity, imageStyle.filter];
  });
}

async function saved(page: Page) {
  return page.evaluate(() => {
    const value = JSON.parse(sessionStorage.getItem('loot-craft-v1')!);

    return JSON.stringify({ item: value.item, spent: value.spent, log: value.log, past: value.past });
  });
}

for (const width of [390, 1440]) {
  void test('Fracturing Orb disables after fracture, explains the reason and resets on undo at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU', hasTouch: width === 390, reducedMotion: 'reduce' });
    page.setDefaultTimeout(15000);
    try {
      await page.addInitScript(() => { Math.random = () => 0; });
      await page.goto(server.resolvedUrls!.local[0]! + 'crafting');
      await start(page);
      const card = page.locator('.emulator article.item');
      assert.ok(await card.locator('.words ul > li').count() >= 4);
      const button = await orb(page, 'Fracturing Orb');
      await button.waitFor();
      assert.equal(await blocked(button), false);
      const enabledColor = await color(button);
      await drop(page);
      await card.locator('li.fractured').waitFor();
      assert.equal(await card.locator('li.fractured').count(), 1);
      const baseline = await saved(page);
      assert.equal(await blocked(button), true, 'the already-used orb must be disabled in the shelf');
      assert.notDeepEqual(await color(button), enabledColor, 'the blocked orb must look different (dimmed/grey)');
      if (width === 390) {
        await button.tap({ force: true });
        const explanation = page.getByText(reason).filter({ visible: true });

        await explanation.first().waitFor();
      } else {
        await button.hover();
        const title = await button.getAttribute('title');
        const desc = await button.getAttribute('aria-describedby');
        const described = desc ? await page.locator('[id=' + JSON.stringify(desc) + ']').allTextContents() : [];
        const visible = await page.getByText(reason).filter({ visible: true }).allTextContents();

        assert.match([title, ...described, ...visible].join(' '), reason);
      }

      // A blocked attempt cannot select the currency or mutate the saved craft.
      await button.click({ force: true });
      await card.click({ position: { x: 20, y: 20 } });
      assert.equal(await saved(page), baseline);
      const exalt = await orb(page, 'Exalted Orb');
      assert.equal(await blocked(exalt), false, 'other currency remains available');
      await page.getByRole('button', { name: 'Шаг назад' }).click();
      await card.locator('li.fractured').waitFor({ state: 'detached' });
      const undoOrb = await orb(page, 'Fracturing Orb');
      assert.equal(await blocked(undoOrb), false);
      await drop(page);
      await card.locator('li.fractured').waitFor();
      await start(page);
      const fresh = await orb(page, 'Fracturing Orb');
      assert.equal(await blocked(fresh), false, 'new unfractured item must enable orb');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}


void test('crafted fracture from Essence of the Breach also disables the orb in the actual shelf', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, locale: 'ru-RU', reducedMotion: 'reduce' });
  try {
    await page.addInitScript(() => { Math.random = () => .3; });
    await page.goto(server.resolvedUrls!.local[0]! + 'crafting');
    const card = page.locator('.emulator article.item');
    await card.waitFor();
    assert.match(await card.innerText(), /Breach Ring/u);
    await drop(page, 'Orb of Alchemy');
    await drop(page, 'Exalted Orb');
    await drop(page, 'Essence of the Breach');
    await card.locator('li.fractured.crafted').waitFor();
    assert.ok(await card.locator('.words ul > li').count() >= 5);
    const button = await orb(page, 'Fracturing Orb');
    assert.equal(await blocked(button), true);
    const baseline = await saved(page);
    await drop(page);
    assert.equal(await saved(page), baseline, 'even a simulated drag may not bypass the fracture rule');
  } finally {
    await page.close();
  }
});
