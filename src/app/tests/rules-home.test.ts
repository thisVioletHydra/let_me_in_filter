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

test('rules retain every desktop row and expand the same evidence on mobile', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting-rules');
    const rules = page.locator('.rules');
    const table = rules.getByRole('table');
    await table.waitFor();
    const rows = await table.locator('[data-rule]').count();
    assert.ok(rows >= 68);
    const desktop = table.locator('[data-rule="rarity-limits"]');
    await desktop.locator('td').last().locator(':scope > details > summary').click();
    const source = await desktop.getByRole('link').first().getAttribute('href');
    assert.equal(await desktop.getAttribute('data-number'), '1');
    const text = await desktop.locator('td').first().locator(':scope > .item-text').innerText();
    await page.setViewportSize({ width: 390, height: 844 });
    await table.waitFor({ state: 'detached' });
    const cards = rules.locator('details[data-rule]');
    await cards.first().waitFor();
    assert.equal(await cards.count(), rows);
    const first = cards.first();
    assert.equal(await first.getAttribute('data-number'), '1');
    assert.match(await first.locator(':scope > summary').innerText(), /0 свойств.*1\+1.*3\+3/u);
    assert.equal(await first.getByRole('link').count(), 0);
    await first.locator(':scope > summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await first.getAttribute('open'), '');
    assert.equal(await first.locator('.details > p').innerText(), text);
    assert.equal(await first.getByRole('link').first().getAttribute('href'), source);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 391);
    await first.locator(':scope > summary').click();
    assert.equal(await first.getAttribute('open'), null);
  } finally {
    await page.close();
  }
});

for (const width of [1440, 390]) {
  test(`home names all three real destinations at ${width}px`, async () => {
    const root = server.resolvedUrls!.local[0];
    const destinations = [
      { role: 'button', name: 'Открыть каталог', path: '', heading: '.collection:visible' },
      { role: 'link', name: 'Оценить билд', path: 'build-cost', heading: '#budget-title' },
      { role: 'link', name: 'Подобрать крафт', path: 'craft', heading: '.magic-bases h1' },
    ] as const;

    for (const destination of destinations) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, locale: 'ru-RU', hasTouch: width === 390 });
      try {
        await page.goto(root + 'home');
        await page.getByRole(destination.role, { name: destination.name, exact: true }).click();
        await page.waitForURL(root + destination.path);
        await page.locator('.home').waitFor({ state: 'detached' });
        await page.locator(destination.heading).waitFor();
      } finally {
        await page.close();
      }
    }
  });
}

for (const width of [390, 1440]) {
  test(`crafting rules illustrate the named materials without losing their audit status at ${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU' });
    const examples = [
      ['bloodvial', 'supported', [/комаки|komaki/iu, /эльдр|eldra/iu, /ритв|rithva/iu, /севир|sevira/iu]],
      ['forgemark', 'supported', [/желез|iron/iu, /шкур|hide/iu, /золот|gold/iu]],
      ['forgemark-desecrated', 'needs_review', [/желез|iron/iu, /шкур|hide/iu, /золот|gold/iu]],
      ['magnitudes', 'supported', [/Sovereign Alloy|державный сплав/iu]],
      ['flux', 'contradicted', [/Blazing Flux|пылающий флюкс/iu, /Chilling Flux|леденящий флюкс/iu, /Crackling Flux|искрящийся флюкс/iu]],
    ] as const;
    try {
      await page.goto(server.resolvedUrls!.local[0] + 'crafting-rules');

      for (const [id, status, names] of examples) {
        const row = page.locator(`.rules [data-rule="${id}"]`);
        await row.waitFor();
        assert.equal(await row.getAttribute('data-status'), status);
        if (await row.evaluate(element => element instanceof HTMLDetailsElement && !element.open)) {
          await row.locator(':scope > summary').click();
        }

        await row.scrollIntoViewIfNeeded();
        const labels = await row.locator('img').evaluateAll(async images => Promise.all(images.map(async image => {
          if (!(image instanceof HTMLImageElement)) return '';

          try {
            await image.decode();
          } catch {
            return '';
          }

          const label = image.parentElement;

          return [image.alt, image.title, label?.getAttribute('data-peek'), label?.getAttribute('aria-label'), label?.textContent?.trim().slice(0, 90)].filter(Boolean).join(' ');
        })));

        for (const name of names) assert.ok(labels.some(label => name.test(label)), `${id}: missing illustrated item ${name}, labels: ${labels.join(', ')}`);
      }

      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } finally {
      await page.close();
    }
  });
}

test('Focus spell level weight is disclosed as a scenario, not a measured probability', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
  try {
    await page.goto(server.resolvedUrls!.local[0] + 'crafting-rules');
    const block = page.locator('details').filter({ has: page.locator('summary').filter({ hasText: 'Шансы свойств' }) }).first();
    await block.locator(':scope > summary').click();
    await block.getByLabel('Тип предмета').selectOption('Focus');
    await block.getByLabel('База').selectOption('Voodoo Focus');
    await block.getByLabel('Уровень предмета').fill('82');
    const row = block.getByRole('row').filter({ hasText: '+1 to Level of all Spell Skills' });
    await row.waitFor();
    assert.ok(await block.locator('a[href^="https://poecraftingsolver.com/mods/foci"]').count(), 'source of estimated spell damage weights should be visible');
    assert.ok(await block.locator('a[href*="craftofexile.com"]').count(), 'source of estimated weight 250 should be visible');
    const description = await block.innerText();
    assert.match(description, /250/u);
    assert.match(await row.innerText(), /0[.,]65\d?\s*%/u);
    assert.match(description, /100\s*[–—-]\s*1[\s\u00a0]?000/u);
    assert.match(description, /приблиз|оцен|не измер|неизвест/u);
  } finally {
    await page.close();
  }
});
