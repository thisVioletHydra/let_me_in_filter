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
