import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

// An open tab of the emulator changes only by the owner's own click: not by the tab on the other
// side of the card, not by a throw, a step back, another base or a reload.
const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

nodeTest('the tabs on the two sides of the card are independent and stay open', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 } });
  await page.goto(`${server.resolvedUrls!.local[0]}crafting`);
  await page.locator('.emulator .item').waitFor();

  const open = () => page.evaluate(() => ['.stash', '.sockets'].map(side => document.querySelector(`.emulator ${side} .chips button[aria-pressed=true]`)!.textContent!.trim()));
  const tab = (side: string, name: string) => page.locator(`.emulator ${side} .chips button`, { hasText: name }).click();
  const take = async (base: string) => {
    await page.locator('.emulator .base .open').click();
    await page.getByRole('dialog').getByRole('searchbox').fill(base);
    await page.getByRole('dialog').getByRole('button', { name: base }).first().click();
  };
  const chosen = ['Кровь и железо', 'Ядра душ'];

  await take('Vaal Gloves');
  await tab('.stash', chosen[0]!);
  await tab('.sockets', chosen[1]!);
  assert.deepEqual(await open(), chosen);

  await page.locator('.emulator .sockets .icons.rest .grid button').first().click();
  await page.locator('.emulator .item').click();
  assert.deepEqual(await open(), chosen, 'after a soul core');
  await page.getByRole('button', { name: 'Шаг назад' }).click();
  assert.deepEqual(await open(), chosen, 'after a step back');
  await take('Lazuli Ring');
  assert.deepEqual(await open(), chosen, 'on an item without sockets');
  await page.reload();
  await page.locator('.emulator .item').waitFor();
  assert.deepEqual(await open(), chosen, 'after a reload');
  await page.close();
});

nodeTest('the mobile currency dock selects, returns to the item and cancels without spending', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', reducedMotion: 'reduce' });
  await page.goto(`${server.resolvedUrls!.local[0]}crafting`);
  const item = page.locator('.emulator .item');
  await item.waitFor();
  const currency = page.getByRole('button', { name: 'Orb of Transmutation', exact: true });
  const dock = page.locator('.selection-dock');
  await currency.click();
  await dock.waitFor();
  assert.ok(await item.evaluate(element => element.classList.contains('normal')));
  await dock.getByRole('button', { name: 'К предмету', exact: true }).click();
  await item.click();
  assert.ok(await item.evaluate(element => element.classList.contains('magic')));
  await dock.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Шаг назад' }).click();
  assert.ok(await item.evaluate(element => element.classList.contains('normal')));
  await currency.click();
  await dock.getByRole('button', { name: 'Отмена' }).click();
  await dock.waitFor({ state: 'hidden' });
  assert.ok(await item.evaluate(element => element.classList.contains('normal')));
  await page.close();
});
