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

const englishStat = 'Minions have +12% to all Elemental Resistances';
const russianStat = /Приспешники имеют \+12% к сопротивлению всем стихиям/iu;
// Official in-game wording as transcribed in https://poe2db.tw/us/Pale_Sovereigns_Demand.

for (const width of [390, 1440]) {
  void test('Sovereign bonus list comes before all gear count controls at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU', hasTouch: width === 390, reducedMotion: 'reduce' });
    try {
      await page.goto(server.resolvedUrls!.local[0]! + 'sovereign-diamond');
      const bonuses = page.locator('#sovereign-bonuses');
      const gear = page.locator('.gear');
      await bonuses.waitFor();
      await gear.waitFor();
      const [bonusesBox, gearBox] = await Promise.all([bonuses.boundingBox(), gear.boundingBox()]);
      assert.ok(bonusesBox && gearBox);
      assert.ok(bonusesBox.y < gearBox.y, 'the bonus list should be above the item-count configuration');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.ok(await page.locator('.diamond').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
    } finally {
      await page.close();
    }
  });

  void test('English game text opens Russian tooltip and reacts to equipped tag counts at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU', hasTouch: width === 390, reducedMotion: 'reduce' });
    page.setDefaultTimeout(12000);
    try {
      await page.goto(server.resolvedUrls!.local[0]! + 'sovereign-diamond');
      const bonuses = page.locator('#sovereign-bonuses');
      await bonuses.waitFor();
      const term = bonuses.getByText(englishStat, { exact: true });
      await term.waitFor();
      const tooltip = page.getByRole('tooltip').filter({ hasText: russianStat });
      assert.equal(await tooltip.isVisible(), false, 'Russian is an on-demand explanation, not the primary line');
      if (width === 390)
        await term.tap();
      else
        await term.focus();

      await tooltip.waitFor();
      const tooltipBox = await tooltip.boundingBox();
      assert.ok(tooltipBox && tooltipBox.x >= 0 && tooltipBox.x + tooltipBox.width <= width + 1);
      assert.match(await tooltip.innerText(), russianStat);
      const track = bonuses.getByRole('progressbar');
      const total = Number(await track.getAttribute('aria-valuemax'));
      assert.equal(total, 8);
      assert.equal(await track.getAttribute('aria-valuenow'), '0');
      await page.getByRole('button', { name: /Увеличить Minion/iu }).click();
      assert.equal(await track.getAttribute('aria-valuenow'), '1');
      assert.ok(await bonuses.locator('li.active').getByText(englishStat, { exact: true }).isVisible());
      await page.getByRole('button', { name: /Увеличить Physical/iu }).click();
      assert.equal(await track.getAttribute('aria-valuenow'), '2');
      await page.getByRole('button', { name: /Уменьшить Minion/iu }).click();
      assert.equal(await track.getAttribute('aria-valuenow'), '1');
      assert.ok(await page.locator('.diamond').getByRole('link').filter({ hasText: /трейд/iu }).count());
    } finally {
      await page.close();
    }
  });
}
