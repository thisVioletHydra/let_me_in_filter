import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const ids = ['winter-wolf', 'gembloom-skull', 'candlemass', 'lost-lute', 'crowbell', 'clan-relic', 'garukhan', 'traditions-toll', 'kabala', 'venom-draught', 'flame-core', 'gemrot-skull', 'mighty-silverfist', 'sacrificial-heart', 'karui-lesson', 'hinekora', 'tawhoa', 'tasalio', 'ngamahu', 'justice', 'dark-mists', 'tattoo-of-hinekora', 'sulphite-potion', 'mysterious-vial', 'dear-veronica', 'gemcrust-skull', 'pleasure-and-pain', 'oriana', 'legacy-of-the-precursors', 'vorana', 'uhtred', 'medved', 'olroth'];
const key = 'loot.campaign-rewards';

nodeTest.before(async () => { await server.listen(); });
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

for (const english of [false, true]) {
  nodeTest(`campaign checklist keeps all rewards, progress and protected reset (${english ? 'EN' : 'RU'})`, async () => {
    const context = await browser.newContext({ viewport: { width: english ? 1440 : 390, height: 844 }, locale: english ? 'en-US' : 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block' });
    const root = server.resolvedUrls!.local[0];
    const origin = new URL(root).origin;
    await context.route(/^https?:/u, async route => {
      if (new URL(route.request().url()).origin === origin) await route.continue();
      else await route.abort();
    });
    await context.addInitScript(({ key, initial }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(initial));
    }, { key, initial: ids.slice(0, 1) });
    const page = await context.newPage();
    try {
      await page.goto(root + (english ? 'en/' : '') + 'campaign-rewards', { waitUntil: 'domcontentloaded' });
      const campaign = page.locator('.campaign');
      const checkboxes = campaign.getByRole('checkbox');
      await checkboxes.last().waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(await checkboxes.evaluateAll(elements => elements.map(element => element.id.replace('reward-', ''))), ids);
      assert.equal(await campaign.locator('.act-card').count(), 7);
      assert.equal(await campaign.locator('[role=progressbar]').getAttribute('aria-valuenow'), '1');
      assert.equal(await campaign.locator('[role=progressbar]').getAttribute('aria-valuemax'), String(ids.length));
      assert.equal(await checkboxes.first().isChecked(), true, 'previously saved reward remains checked');
      assert.equal(await campaign.locator('.act-banner').first().evaluate(element => getComputedStyle(element, '::before').backgroundImage.includes('/campaign-art/act-1.webp')), true);
      assert.equal(await campaign.locator('.act-banner').nth(5).evaluate(element => getComputedStyle(element, '::before').backgroundImage.includes('/campaign-art/act-6.webp')), true);
      assert.equal(await campaign.locator('.progress-meter > div').evaluate(element => getComputedStyle(element).transitionDuration), '0s', 'reduced motion disables transitions');
      assert.ok(await campaign.evaluate(element => element.scrollWidth <= element.clientWidth + 1), 'no content overflow');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no document overflow');
      const filters = campaign.locator('.filters button');
      await filters.nth(1).click();
      assert.equal(await checkboxes.count(), ids.length - 1);
      await campaign.locator("#reward-gembloom-skull").click();
      assert.equal(await checkboxes.count(), ids.length - 2, 'checked reward is removed from remaining list');
      assert.equal(await campaign.locator('[role=progressbar]').getAttribute('aria-valuenow'), '2');
      await filters.nth(2).click();
      assert.equal(await checkboxes.count(), 2);
      assert.deepEqual(await page.evaluate(name => JSON.parse(localStorage.getItem(name) ?? '[]'), key), ids.slice(0, 2));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await checkboxes.last().waitFor();
      assert.equal(await checkboxes.count(), ids.length);
      assert.equal(await checkboxes.nth(1).isChecked(), true, 'check survives reload');
      const reset = campaign.getByRole('button', { name: english ? 'New character' : 'Новый персонаж' });
      await reset.click();
      const dialog = campaign.locator('dialog[open]');
      await dialog.waitFor();
      assert.equal(await campaign.locator('[role=progressbar]').getAttribute('aria-valuenow'), '2');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.ok(await reset.evaluate(element => document.activeElement === element));
      assert.equal(await checkboxes.nth(1).isChecked(), true, 'cancel leaves prior progress');
      await reset.click();
      await dialog.getByRole('button', { name: english ? 'Reset progress' : 'Сбросить отметки' }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await campaign.locator('[role=progressbar]').getAttribute('aria-valuenow'), '0');
      assert.equal(await campaign.locator('input:checked').count(), 0);
      assert.deepEqual(await page.evaluate(name => JSON.parse(localStorage.getItem(name) ?? '[]'), key), []);
      await filters.nth(2).click();
      await campaign.getByRole('heading', { name: english ? 'No rewards collected yet' : 'Пока нет взятых наград' }).waitFor();
      await campaign.getByRole('button', { name: english ? 'Show all rewards' : 'Показать все награды' }).click();
      assert.equal(await checkboxes.count(), ids.length);
      if (english) {
        const text = await campaign.locator('.reward-toolbar').innerText();
        assert.match(text, /Remaining/u);
        assert.doesNotMatch(text, /[а-яё]/iu);
      }
    } finally {
      await context.close();
    }
  });
}

nodeTest('all campaign rewards complete: total, act states, empty remaining filter', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  try {
    await page.addInitScript(({ key, ids }) => localStorage.setItem(key, JSON.stringify(ids)), { key, ids });
    await page.goto(server.resolvedUrls!.local[0] + 'campaign-rewards');
    const campaign = page.locator('.campaign');
    await campaign.locator('.act-card').last().waitFor();
    assert.equal(await campaign.locator('.act-card.complete').count(), 7);
    assert.equal(await campaign.locator('[role=progressbar]').getAttribute('aria-valuenow'), String(ids.length));
    await campaign.locator('.filters button').nth(1).click();
    assert.equal(await campaign.getByRole('checkbox').count(), 0);
    await campaign.getByRole('heading', { name: 'Все бонусы собраны' }).waitFor();
  } finally {
    await page.close();
  }
});
