// Run after pnpm build --mode pages: node --test src/build/tests/release-browser.mjs
// Exercise the real published entry A, with an instrumented, independently served entry B.
import { chromium } from 'playwright-core';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import nodeTest from 'node:test';

const root = 'https://studio.test/let_me_in_filter/';
const dist = process.env.PAGES_DIST || 'dist';
const metadata = JSON.parse(await fsPromises.readFile(path.join(dist, 'release.json'), 'utf8'));
const next = { ...metadata, hash: 'b01df00', entry: 'assets/update-fixture.js' };
const entry = `window.lootRelease = { ...window.lootRelease, hash: 'b01df00', entry: import.meta.url, start() {
  window.starts = (window.starts || 0) + 1;
  document.querySelector('#app').textContent = 'Новое приложение';
  window.dispatchEvent(new Event('loot-ready'));
}};`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
nodeTest.after(() => browser.close());
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };

async function run(t) {
  const context = await browser.newContext({ locale: 'ru-RU', serviceWorkers: 'block' });
  t.after(() => context.close());
  const page = await context.newPage();
  let published = metadata;
  let documents = 0;
  let stalled = false;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (!url.href.startsWith(root))
      return route.abort();

    const name = url.pathname.slice(new URL(root).pathname.length);
    if (name === 'release.json')
      return route.fulfill({ json: published });

    if (name === next.entry)
      return route.fulfill({ body: entry, contentType: 'text/javascript' });

    if (name === 'offline-files.json')
      return route.fulfill({ json: stalled ? ['assets/optional-other-screen.js'] : [] });

    // Leave an unrelated request pending until this isolated context closes.
    if (name === 'assets/optional-other-screen.js')
      return;

    const filename = path.extname(name) ? name : 'index.html';
    if (route.request().isNavigationRequest())
      documents++;

    try {
      const body = await fsPromises.readFile(path.join(dist, filename));

      return await route.fulfill({ body, contentType: mime[path.extname(filename)] });
    } catch {
      return route.fulfill({ status: 404 });
    }
  });
  await page.goto(root + 'home');
  await page.waitForFunction(() => window.lootRelease && document.querySelector('#app .catalog') && !document.querySelector('[data-update-blocked]'), null, { timeout: 20000 });
  // Count continuous VISIBLE intervals only. A notification in a background tab doesn't count.
  await page.evaluate(() => {
    window.noticeTimes = [];
    window.originalDoc = document;
    let since;
    const sample = () => {
      const visible = !document.hidden && [...document.querySelectorAll('[role="status"]')]
        .some(element => /обновлен/i.test(element.textContent) && element.checkVisibility());
      if (visible && since === undefined)
        since = performance.now();

      if (!visible && since !== undefined) {
        window.noticeTimes.push({ duration: performance.now() - since, end: performance.now() });
        since = undefined;
      }
    };
    new MutationObserver(sample).observe(document.body, { childList: true, subtree: true, attributes: true });
    document.addEventListener('visibilitychange', sample);
  });
  const toast = page.getByRole('status').filter({ hasText: /обновлен/i });
  async function tick() {
    const result = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/release.json'));
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await result;
  }

  return {
    page,
    toast,
    tick,
    publish: (value) => { published = value; },
    stall: () => { stalled = true; },
    documents: () => documents,
  };
}

async function readableHandover(r) {
  await r.page.waitForFunction(() => window.starts === 1, null, { timeout: 16000 });
  await r.page.waitForFunction(() => window.noticeTimes.some(notice => notice.end >= window.unblockedAt), null, { timeout: 5000 });
  const last = await r.page.evaluate(() => window.noticeTimes.at(-1));
  assert.ok(last.duration >= 1400, 'Visible update notice: ' + JSON.stringify(last));
  await r.toast.first().waitFor({ state: 'hidden', timeout: 5000 });
  await r.page.evaluate(() => {
    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await r.page.waitForTimeout(180);
  assert.equal(await r.page.evaluate(() => document === window.originalDoc && window.starts === 1), true);
  assert.equal(r.documents(), 1);
}

nodeTest('Same running release or invalid metadata: no update toast, restart or navigation', async t => {
  const r = await run(t);

  for (const value of [metadata, { ...next, hash: metadata.hash }, { ...next, entry: 'https://invalid.test/new.js' }]) {
    r.publish(value);
    await r.tick();
    await r.page.waitForTimeout(130);
    assert.equal(await r.toast.count(), 0);
    assert.equal(await r.page.evaluate(() => window.lootRelease.hash), metadata.hash);
    assert.equal(await r.page.evaluate(() => window.noticeTimes.length), 0);
  }

  assert.equal(r.documents(), 1);
});

for (const mode of ['ordinary', 'optional prefetch stalls', 'long edit']) {
  nodeTest('Pages handover: ' + mode, async t => {
    const r = await run(t);
    await r.page.evaluate(() => { document.body.dataset.updateBlocked = ''; });
    if (mode === 'optional prefetch stalls')
      r.stall();

    r.publish(next);
    await r.tick();
    if (mode === 'long edit')
      await r.page.waitForTimeout(10000);

    assert.equal(await r.page.evaluate(() => window.starts || 0), 0);
    await r.page.evaluate(() => {
      window.unblockedAt = performance.now();
      delete document.body.dataset.updateBlocked;
    });
    await readableHandover(r);
  });
}

nodeTest('User who returns to a background tab sees the update notice', async t => {
  const r = await run(t);
  // Chromium headless doesn't expose native tab switching. Model only the visibility API;
  // the app, release entry, DOM, network and wall clock all remain real.
  await r.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  r.publish(next);
  await r.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await r.page.waitForTimeout(3300);
  assert.equal(await r.page.evaluate(() => window.starts || 0), 0);
  await r.page.evaluate(() => {
    window.unblockedAt = performance.now();
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await readableHandover(r);
});
