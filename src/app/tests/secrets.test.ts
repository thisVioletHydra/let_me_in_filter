import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

test('mobile menu opens secrets and preserves the collection across reloads', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]!);
    await page.getByRole('button', { name: 'Разделы', exact: true }).click();
    const menu = page.getByRole('dialog', { name: 'Разделы' });
    await menu.getByRole('button', { name: 'Секреты PoE', exact: true }).click();
    await page.waitForURL(/\/secrets\/?$/u);
    await menu.waitFor({ state: 'hidden' });
    const ring = page.locator('[data-secret="the-taming"]');
    const owned = ring.getByRole('checkbox', { name: 'Есть в моей коллекции' });
    await owned.check();
    await page.reload();
    assert.ok(await owned.isChecked());
    assert.match(await ring.innerText(), /Berek.s Grip/u);
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('[data-secret="the-taming"] img')].every(image => image.complete && image.naturalWidth > 0));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const grip = ring.getByRole('button', { name: /Berek.s Grip.*Уловка Берека/u });
    await grip.click();
    const popup = page.getByRole('dialog', { name: "Berek's Grip" });
    await popup.waitFor();
    assert.match(await popup.innerText(), /Кольцо с двумя камнями/u);
    assert.match(await popup.innerText(), /Сопротивления холоду и молнии/u);
    await page.waitForFunction(() => {
      const art = document.querySelector<HTMLImageElement>('.annotation-dialog img');

      return Boolean(art?.complete && art.naturalWidth > 0);
    });
    await popup.getByRole('button', { name: 'Закрыть' }).click();
    await owned.uncheck();
  } finally {
    await context.close();
  }
});

test('English card links open the right chapter, distinguish mysteries and never mark them as obtained', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'en/secrets/makoto');
    const sword = page.locator('[data-secret="makoto"]');
    await sword.getByRole('checkbox', { name: 'In my collection' }).waitFor();
    assert.ok(await sword.evaluate(node => node instanceof HTMLDetailsElement && node.open));
    assert.match(await sword.innerText(), /middle statue/u);
    assert.match(await sword.getByRole('link', { name: 'In the video 1:39' }).getAttribute('href') ?? '', /t=99s$/u);
    await sword.locator('.steps').getByRole('button', { name: 'Hiltless', exact: true }).first().click();
    const annotation = page.getByRole('dialog', { name: 'Hiltless' });
    await annotation.waitFor();
    assert.match(await annotation.innerText(), /Arced Blade/u);
    await page.keyboard.press('Escape');
    await annotation.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('[data-secret="echo-of-kalandra"]').count(), 0);
    await page.goto(server.resolvedUrls!.local[0]! + 'en/secrets/echo-of-kalandra');
    await page.waitForURL(/\/en\/news\/echo-of-kalandra\/?$/u);
    const echo = page.locator('[data-secret="echo-of-kalandra"]');
    await echo.locator('.news-status').waitFor();
    assert.match(await echo.innerText(), /Officially disabled/u);
    assert.equal(await echo.getByRole('checkbox').count(), 0);
    const leads = page.locator('section[aria-labelledby="secrets-leads"]');
    assert.equal(await leads.locator('input[type="checkbox"]').count(), 0);
    assert.equal(await leads.locator('details').count(), 5);
    assert.equal(await leads.locator('[data-secret="eye-of-the-dreamer"]').getByRole('link', { name: /In the video/u }).count(), 0);
  } finally {
    await context.close();
  }
});

test('desktop secret index opens collapsed cards, remains sticky and follows manual scrolling', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'secrets');
    const nav = page.getByRole('navigation', { name: 'Навигация по секретам' });
    const makoto = nav.locator('[data-nav="makoto"]');
    await makoto.focus();
    await page.keyboard.press('Enter');
    const sword = page.locator('[data-secret="makoto"]');
    await sword.getByRole('checkbox').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-nav="makoto"]')?.getAttribute('aria-current') === 'location');
    assert.ok(await sword.evaluate(node => node.getBoundingClientRect().top >= document.querySelector('.secrets')!.getBoundingClientRect().top - 2));
    await sword.getByRole('checkbox').check();
    const last = nav.locator('[data-nav="prospero"]');
    await last.click();
    await page.waitForFunction(() => document.querySelector<HTMLDetailsElement>('[data-secret="prospero"]')?.open === true);
    assert.equal(await last.getAttribute('aria-current'), 'location');
    assert.ok(await nav.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const scroll = document.querySelector('.secrets')!.getBoundingClientRect();

      return rect.top >= scroll.top - 2 && rect.bottom <= scroll.bottom + 2;
    }));
    await page.locator('.secrets').evaluate(node => node.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('[data-nav="the-taming"]')?.getAttribute('aria-current') === 'location');
    assert.ok(await sword.getByRole('checkbox').isChecked());
  } finally {
    await context.close();
  }
});

test('390px secret selector jumps to cards without taking article width or trapping scrolling', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'en/secrets');
    const picker = page.getByLabel('Jump to a secret');
    await picker.selectOption('prospero');
    const last = page.locator('[data-secret="prospero"]');
    await page.waitForFunction(() => {
      const card = document.querySelector<HTMLDetailsElement>('[data-secret="prospero"]');
      const nav = document.querySelector('.secret-nav');

      return card?.open && !!nav && card.getBoundingClientRect().top < innerHeight && card.getBoundingClientRect().bottom > nav.getBoundingClientRect().bottom;
    });
    assert.equal(await picker.inputValue(), 'prospero');
    assert.ok(await last.isVisible());
    await picker.selectOption('makoto');
    await page.locator('[data-secret="makoto"]').getByRole('checkbox').waitFor();
    assert.equal(await picker.inputValue(), 'makoto');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.ok(await page.locator('.secret-content').evaluate(node => node.getBoundingClientRect().width >= 340));
  } finally {
    await context.close();
  }
});
