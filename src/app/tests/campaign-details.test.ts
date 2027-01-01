import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const key = 'loot.campaign-rewards';
const data = JSON.parse(await fsPromises.readFile(new URL('../../features/campaign/data/campaign-rewards.json', import.meta.url), 'utf8')) as { acts: { rewards: { id: string }[] }[] };
const rewardIds = data.acts.flatMap(act => act.rewards.map(reward => `reward-${reward.id}`));
const rewardCount = rewardIds.length;

test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

for (const width of [390, 1440]) {
  void test(`all ${rewardCount} campaign rewards open meaningful independent routes at ${width}px`, async () => {
    const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block' });
    const root = server.resolvedUrls!.local[0];
    const origin = new URL(root).origin;

    await context.route(/^https?:/u, async route => {
      if (new URL(route.request().url()).origin === origin)
        await route.continue();
      else
        await route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    // Cold Vite navigation competes with other browser suites in CI. Keep
    // the interaction timeout small; only document navigation gets headroom.
    page.setDefaultNavigationTimeout(20000);
    try {
      await page.goto(root + 'campaign-rewards', { waitUntil: 'domcontentloaded' });
      const campaign = page.locator('.campaign');
      const rows = campaign.locator('.reward-row');
      const progress = campaign.locator('[role=progressbar]');

      await rows.last().waitFor();
      assert.equal(await rows.count(), rewardCount);
      assert.deepEqual(await rows.getByRole('checkbox').evaluateAll(elements => elements.map(element => element.id)), rewardIds);
      const seen = new Set<string>();

      for (let n = 0; n < rewardCount; n++) {
        const row = rows.nth(n);
        const checkbox = row.getByRole('checkbox');
        const id = await checkbox.getAttribute('id');
        const initial = await checkbox.isChecked();
        const before = await progress.getAttribute('aria-valuenow');
        const trigger = row.getByRole('button').first();

        await trigger.waitFor();
        // Both pointer and keyboard activation must be independent of the checkbox.
        if (n === 0) {
          await trigger.focus();
          await trigger.press('Enter');
        } else {
          await trigger.click();
        }

        const dialog = page.getByRole('dialog').filter({ visible: true }).first();
        const controlled = await trigger.getAttribute('aria-controls');
        const detail = await dialog.count() ? dialog : controlled ? page.locator(`[id="${controlled}"]`) : row;
        await detail.waitFor();
        const content = await detail.innerText();

        assert.ok(content.length >= 100, `${id} should explain a route, not just repeat the reward`);
        assert.ok(!seen.has(content), `${id} has duplicate route content`);
        seen.add(content);
        assert.ok(await detail.getByRole('link').count() > 0, `${id} has no source`);
        assert.equal(await checkbox.isChecked(), initial);
        assert.equal(await progress.getAttribute('aria-valuenow'), before);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        if (id === 'reward-lost-lute')
          assert.match(content, /Ogham Farmlands|ферм|угодь/iu);

        if (id === 'reward-mysterious-vial')
          assert.match(content, /Waterwheel|водяное колесо|водян.*колес/iu);

        if (await dialog.count()) {
          await page.keyboard.press('Escape');
          await dialog.waitFor({ state: 'hidden' });
          assert.ok(await trigger.evaluate(element => document.activeElement === element));
        } else {
          await trigger.click();
          assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        }

        assert.equal(await checkbox.isChecked(), initial);
      }

      await rows.first().getByRole('checkbox').click();
      assert.equal(await progress.getAttribute('aria-valuenow'), '1');
      assert.deepEqual(await page.evaluate(name => JSON.parse(localStorage.getItem(name) ?? '[]'), key), ['winter-wolf']);
      await campaign.locator('.filters button').nth(1).click();
      assert.equal(await rows.count(), rewardCount - 1);
      await campaign.locator('.filters button').nth(2).click();
      assert.equal(await rows.count(), 1);
      await page.reload();
      await rows.last().waitFor();
      assert.equal(await rows.first().getByRole('checkbox').isChecked(), true);
    } finally {
      await context.close();
    }
  });
}
