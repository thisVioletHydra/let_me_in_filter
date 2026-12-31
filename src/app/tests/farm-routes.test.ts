import type { Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';
import strategies from '../../features/farm/data/farm-strategies.json' with { type: 'json' };

const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
nodeTest.before(async () => { await server.listen(); });
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

async function openRoute(page: Page, path: string, title: string): Promise<void> {
  const root = server.resolvedUrls!.local[0];
  await page.goto(root + 'farm/' + path, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  const proof = page.locator('.farm-guides details.evidence');
  await proof.locator('summary').click();
  assert.ok(await proof.locator('li a[href^="https://"]').count() > 0, path);
  assert.ok(await proof.locator('li p').count() > 0, path);
  const widths = await page.locator('.farm-guides').evaluate(element => [element.scrollWidth, element.clientWidth]);
  assert.ok((widths[0] ?? 0) <= (widths[1] ?? 0) + 1, path + ' has horizontal scrolling: ' + widths.join('/'));
}

nodeTest('farm pages show route source evidence and preserve links after removing bad guides', async () => {
  const root = server.resolvedUrls!.local[0];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });
  await context.route(/^https?:/u, route => new URL(route.request().url()).origin === new URL(root).origin ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(30_000);
  try {
    await page.goto(root + 'farm', { waitUntil: 'domcontentloaded' });
    const farm = page.locator('.farm-guides');
    await farm.getByText('Фарм без обещаний', { exact: true }).waitFor();
    assert.equal(await farm.locator('.gallery .tile').count(), strategies.length);
    await farm.getByText('Побочные механики', { exact: true }).waitFor();

    const routes = strategies.flatMap(mechanic => mechanic.guides.map(guide => ({ id: mechanic.id + '/' + guide.routeId, title: guide.title })));
    const selected = process.env.RUN_ALL_FARM === '1' ? routes : routes.filter(route => ['expedition/1', 'ritual/3', 'conquer/1'].includes(route.id));

    for (const route of selected)
      await openRoute(page, route.id, route.title);

    await page.goto(root + 'farm/delirium/3', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(root + 'farm/delirium/2');
    await page.getByRole('heading', { name: 'Быстрый Делириум до босса', exact: true }).waitFor();
    await page.goto(root + 'farm/abyss/4', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(root + 'farm/abyss/2');
    await page.goto(root + 'farm/wisp/1', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(root + 'farm');
    await farm.getByText('Побочные механики', { exact: true }).waitFor();
    await page.goto(root + 'en/farm', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Farming without hype', exact: true }).waitFor();
    await page.goto(root + 'en/farm/expedition/1', { waitUntil: 'domcontentloaded' });
    const englishProof = page.locator('.farm-guides details.evidence summary');
    await englishProof.getByText('Sources and evidence', { exact: true }).waitFor();
    await englishProof.click();
    await page.locator('.farm-guides details.evidence li p').first().waitFor();
    assert.deepEqual(errors, []);
    console.log('Farm route evidence checked:', selected.length);
  } finally {
    await context.close();
  }
});

nodeTest('mechanic overview explains gameplay, nuances and sources before farm routes, on mobile and desktop', async () => {
  const root = server.resolvedUrls!.local[0];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });
  await context.route(/^https?:/u, route => new URL(route.request().url()).origin === new URL(root).origin ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(30_000);
  try {
    await page.goto(root + 'farm', { waitUntil: 'domcontentloaded' });

    for (const [index, mechanic] of strategies.entries()) {
      await page.locator('.gallery .tile').nth(index).click();
      await page.waitForURL(root + 'farm/' + mechanic.id);
      const block = page.locator('.reader .how-to');
      await block.getByRole('heading', { name: 'Как играть', exact: true }).waitFor();
      assert.ok(await block.locator('ol li').count() >= 3, mechanic.id);
      const icons = block.locator('.step-icon img');
      assert.equal(await icons.count(), await block.locator('ol li').count(), mechanic.id);
      await icons.first().scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const image = document.querySelector('.reader .step-icon img');

        return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
      });
      assert.ok(await block.locator('.tips li').count() >= 2, mechanic.id);
      await block.getByText('Источники по правилам механики · 1.0.1', { exact: true }).click();
      assert.ok(await block.locator('a[href^="https://"]').count() > 0, mechanic.id);
      const width = await page.locator('.farm-guides').evaluate(element => [element.scrollWidth, element.clientWidth]);
      assert.ok((width[0] ?? 0) <= (width[1] ?? 0) + 1, mechanic.id);
      assert.equal(await page.locator('.choice').count(), mechanic.guides.length);
      await page.locator('.page-head .back').click();
      await page.waitForURL(root + 'farm');
    }

    await page.goto(root + 'farm/delirium', { waitUntil: 'domcontentloaded' });
    const colors = page.locator('.mirror-colors');
    await colors.waitFor();
    assert.equal(await colors.locator('li').count(), 5);
    assert.equal(await colors.locator('img.mirror-icon').count(), 5);
    const talents = page.locator('.reader .how-to button.talent');
    assert.ok(await talents.count() >= 3);
    const talent = page.getByRole('button', { name: 'О таланте: I see your true nature now!', exact: true });
    await talent.waitFor();
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.evaluate(() => navigator.clipboard.writeText('unchanged'));
    await talent.click();
    const talentCard = page.locator('.talent-card:popover-open');
    await talentCard.getByText('I see your true nature now!', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'unchanged');
    await talentCard.getByRole('button', { name: 'Копировать название (EN)', exact: true }).click();
    await talentCard.getByRole('button', { name: 'Скопировано', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'I see your true nature now!');
    const bounds = await talentCard.boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 390 && bounds.y >= 0 && bounds.y + bounds.height <= 844);
    await page.keyboard.press('Escape');
    await talentCard.waitFor({ state: 'hidden' });
    const compass = page.locator('.compass .track img');
    assert.equal(await compass.count(), 8);
    await page.getByRole('button', { name: 'К маршрутам', exact: true }).click();
    assert.equal(await page.locator('.routes-title').evaluate(element => element === document.activeElement), true);
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.equal(await page.locator('.reader .how-to').count(), 1);
    const desktop = await page.locator('.farm-guides').evaluate(element => [element.scrollWidth, element.clientWidth]);
    assert.ok((desktop[0] ?? 0) <= (desktop[1] ?? 0) + 1);
    await page.locator('.choice').first().click();
    await page.waitForURL(root + 'farm/delirium/1');

    await page.goto(root + 'farm/vaal', { waitUntil: 'domcontentloaded' });
    const transcendent = page.getByRole('button', { name: 'О таланте: Transcendent Progress', exact: true });
    await transcendent.click();
    const templeCard = page.locator('.talent-card:popover-open');
    await templeCard.getByText('Выдающийся прогресс', { exact: true }).waitFor();
    assert.match(await templeCard.innerText(), /не улучшает комнаты автоматически/u);
    await templeCard.getByRole('button', { name: 'Закрыть карточку таланта', exact: true }).click();
    await templeCard.waitFor({ state: 'hidden' });
    const chamber = page.locator('.mechanic-phrase .entity').filter({ hasText: 'Royal Access Chamber' }).first();
    assert.equal(await chamber.evaluate(element => getComputedStyle(element).color), 'rgb(232, 188, 143)');

    await page.goto(root + 'farm', { waitUntil: 'domcontentloaded' });
    const reference = page.locator('.incidental .note-details');
    await reference.first().waitFor();
    assert.equal(await reference.count(), 3);

    for (const card of await reference.all()) {
      await card.locator('summary').first().click();
      await card.getByRole('heading', { name: 'Как играть', exact: true }).waitFor();
      assert.ok(await card.locator('ol li').count() >= 3);
    }

    await page.goto(root + 'en/farm/delirium', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'How to play', exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Mirror shard colours', exact: true }).waitFor();
    await page.getByRole('button', { name: 'About talent: I see your true nature now!', exact: true }).waitFor();
    assert.doesNotMatch(await page.locator('.reader .how-to').innerText(), /[а-яё]/iu);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
