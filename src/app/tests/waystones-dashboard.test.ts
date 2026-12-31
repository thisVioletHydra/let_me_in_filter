import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { waystoneRegex } from '#features/waystones/waystone-regex.ts';

import data from '#features/waystones/data/waystone-mods.json' with { type: 'json' };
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

test('waystones mobile uses the exact selected-language query, explicit copy, and persisted choices', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU', hasTouch: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const prefix = server.resolvedUrls!.local[0]!;
    await page.goto(prefix + 'waystones');
    const dashboard = page.locator('.waystones');
    await dashboard.waitFor();
    assert.equal(await dashboard.locator('.mod-group').count(), 4);
    assert.equal(await dashboard.getByRole('checkbox').count(), data.mods.length);
    await page.waitForFunction(() => {
      const image = document.querySelector<HTMLImageElement>('.waystones .hero-art img');

      return image?.complete && image.naturalWidth > 0;
    });
    const query = dashboard.getByTestId('waystone-query');
    const group = dashboard.getByRole('group', { name: 'Язык игрового клиента' });
    const copy = dashboard.locator('.copy-regex');
    const defaults = new Set(data.default);
    assert.equal(await query.textContent(), waystoneRegex(defaults, 'RU'));
    assert.equal(await copy.count(), 1);
    await page.evaluate(() => navigator.clipboard.writeText('unchanged'));
    await group.getByRole('button', { name: 'EN', exact: true }).tap();
    assert.equal(await query.textContent(), waystoneRegex(defaults, 'EN'));
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'unchanged');

    const checkbox = dashboard.locator('[data-mod-id="max-res"] input');
    await dashboard.locator('[data-mod-id="max-res"] .mod-icon').tap();
    defaults.delete('max-res');
    assert.equal(await checkbox.isChecked(), false);
    assert.equal(await query.textContent(), waystoneRegex(defaults, 'EN'));
    await copy.tap();
    await dashboard.getByText('Готово. Вставь в поиск тайника в игре.').waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), waystoneRegex(defaults, 'EN'));

    await page.goto(prefix + 'home');
    await page.goto(prefix + 'waystones');
    await query.waitFor();
    assert.equal(await checkbox.isChecked(), false);
    assert.equal(await group.getByRole('button', { name: 'EN', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await query.textContent(), waystoneRegex(defaults, 'EN'));
    await page.reload();
    await query.waitFor();
    assert.equal(await query.textContent(), waystoneRegex(defaults, 'EN'));
    assert.ok(await dashboard.evaluate(node => node.scrollWidth <= node.clientWidth + 1));

    await dashboard.getByRole('button', { name: 'По умолчанию', exact: true }).tap();
    assert.equal(await query.textContent(), waystoneRegex(new Set(data.default), 'EN'));
    await dashboard.getByRole('button', { name: 'Очистить', exact: true }).tap();
    assert.equal(await dashboard.locator('.modifier.chosen').count(), 0);
    assert.equal(await copy.isDisabled(), true);
    assert.equal(await query.count(), 0);
  } finally {
    await context.close();
  }
});

test('waystones desktop keeps one accessible copy action, prevents over-limit copies, and has a side panel', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]! + 'en/waystones');
    const dashboard = page.locator('.waystones');
    await dashboard.getByRole('heading', { name: 'Waystones', exact: true }).waitFor();
    const panel = dashboard.locator('.regex-panel');
    assert.equal(await panel.evaluate(node => getComputedStyle(node).position), 'sticky');
    assert.equal(await dashboard.getByRole('group', { name: 'Game client language' }).getByRole('button', { name: 'EN', exact: true }).getAttribute('aria-pressed'), 'true');
    const query = dashboard.getByTestId('waystone-query');
    assert.equal(await query.textContent(), waystoneRegex(new Set(data.default), 'EN'));
    await page.evaluate(() => navigator.clipboard.writeText('unchanged'));

    for (const mod of data.mods.filter(mod => !data.default.includes(mod.id))) {
      const checkbox = dashboard.locator('[data-mod-id="' + mod.id + '"] input');
      await checkbox.focus();
      await checkbox.press('Space');
    }

    const copy = dashboard.locator('.copy-regex');
    assert.equal(await copy.count(), 1);
    assert.equal(await query.textContent(), waystoneRegex(new Set(data.mods.map(mod => mod.id)), 'EN'));
    assert.equal(await copy.isDisabled(), true);
    assert.equal(await panel.getByRole('alert').isVisible(), true);
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'unchanged');
    assert.ok(await dashboard.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
  } finally {
    await context.close();
  }
});
