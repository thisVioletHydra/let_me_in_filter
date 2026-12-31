import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => {
  await server.listen();
});
test.after(async () => {
  await browser.close();
  await server.close();
});

test('editor preview shows the scene first, checks a zone and opens technical details only on demand', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
  try {
    await page.goto(server.resolvedUrls!.local[0]!);
    await page.getByRole('button', { name: 'Меню', exact: true }).click();
    await page.getByRole('button', { name: 'Редактор-конструктор' }).click();
    const editor = page.locator('.scene-panel');
    await editor.locator('.stage').waitFor();
    assert.ok(await editor.getByRole('heading', { name: '2. Предпросмотр', exact: true }).isVisible());
    assert.ok(await editor.locator('.scene-name h1').innerText());
    const stage = await editor.locator('.stage').boundingBox();
    assert.ok(stage && stage.y + stage.height <= 900);
    assert.ok(await editor.locator('.scene-status').isVisible());
    assert.equal(await editor.locator('.scene-code pre').count(), 0);
    await editor.getByRole('button', { name: 'Проверить в зоне' }).click();
    const zone = editor.getByRole('spinbutton', { name: 'Уровень зоны' });
    await zone.fill('65');
    assert.equal(await zone.inputValue(), '65');
    assert.ok(await editor.locator('.drop-test').isVisible());
    await editor.getByRole('button', { name: 'Вид правила' }).click();
    assert.equal(await editor.locator('.drop-test').count(), 0);
    await editor.getByRole('button', { name: 'Открыть предпросмотр миникарты' }).click();
    await page.locator('.minimap-dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.minimap-dialog').waitFor({ state: 'hidden' });
    await editor.getByRole('button', { name: 'Код и детали правила' }).click();
    assert.ok(await editor.locator('.scene-code pre').isVisible());
    await editor.getByRole('button', { name: 'Код и детали правила' }).click();
    assert.equal(await editor.locator('.scene-code pre').count(), 0);
  } finally {
    await page.close();
  }
});
