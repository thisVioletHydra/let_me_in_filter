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

for (const width of [1728, 390]) {
  test(`quality has one visible heading and keeps its currencies at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 940 }, locale: 'ru-RU' });

    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting');
      const stash = page.locator('.emulator .stash');
      const mobile = width === 390;

      if (mobile) {
        const tab = stash.getByRole('button', { name: 'Качество', exact: true });
        await tab.click();
        assert.equal(await tab.getAttribute('aria-pressed'), 'true');
        assert.ok(await tab.isVisible());
      }

      const quality = stash.locator('[data-group="Качество"]');
      await quality.getByRole('button', { name: 'Flesh Catalyst', exact: true }).waitFor();

      for (const name of ['Flesh Catalyst', 'Carapace Catalyst', 'Vaal Catalysing Infuser'])
        assert.equal(await quality.getByRole('button', { name, exact: true }).count(), 1);

      // Count the actual visible labels, not CSS class names or aria-only grouping labels.
      // On mobile the tab itself serves as the heading.
      const labels = await stash.getByText(/^Качество$/iu).filter({ visible: true }).evaluateAll(nodes => nodes.filter(node => {
        const { width, height } = node.getBoundingClientRect();

        return width > 2 && height > 2;
      }).length);
      assert.equal(await quality.getByRole('group', { name: 'Качество', exact: true }).count(), 1, 'unnamed currency grouping');
      assert.equal(labels, 1, 'do not repeat the section title in its own folder');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}
