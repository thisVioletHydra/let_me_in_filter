import { chromium } from 'playwright-core';
import { createServer } from 'vite';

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

test('editor library has one search, understandable categories, preserved filters, and explicit add action', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', serviceWorkers: 'block' });

  try {
    const page = await context.newPage();

    await page.goto(server.resolvedUrls!.local[0]!);
    await page.getByRole('button', { name: 'Меню', exact: true }).click();

    await page.getByRole('button', { name: 'Редактор-конструктор' }).click();
    const library = page.locator('.rule-library');
    const query = library.getByRole('searchbox');

    await library.getByRole('heading', { name: 'Выбери предмет или правило' }).waitFor();
    await query.waitFor();
    assert.equal(await page.locator('main.workspace input[type="search"]').count(), 1);
    const categories = library.getByRole('button', { name: 'Категории', exact: true });
    const results = library.locator('.library-results');

    await categories.click();
    await library.locator('#library-mechanics').waitFor();
    assert.ok(await library.locator('#library-static').isVisible());
    assert.ok(await library.locator('.price-tiers button').first().evaluate(node => node.getBoundingClientRect().height >= 44));
    await library.locator('.library-all').click();
    await results.waitFor();
    await query.fill('zz-no-such-base-123');
    await library.getByText('Ничего не найдено', { exact: true }).waitFor();
    await library.getByRole('button', { name: 'Показать все правила' }).click();
    assert.equal(await query.inputValue(), '');
    await query.fill('Divine Orb');
    await results.locator('.rule-row').first().waitFor();
    await query.press('Enter');
    await results.locator('.rule-row.chosen').waitFor();
    assert.equal(await results.locator('.rule-row.chosen').first().getAttribute('aria-pressed'), 'true');

    const countBadge = library.locator('.library-mode button').first().locator('small');
    const oldCount = Number(await countBadge.innerText());

    await library.getByRole('button', { name: 'Добавить правило', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'Создать своё правило' });
    const baseInput = form.locator('#rule-base');
    const create = form.getByRole('button', { name: 'Создать правило' });

    await form.waitFor();
    assert.equal(Number(await countBadge.innerText()), oldCount);
    assert.equal(await create.isDisabled(), true);
    await baseInput.fill('Mageblood');
    assert.equal(await create.isDisabled(), true);
    await form.getByRole('button', { name: 'Отмена' }).click();
    assert.equal(Number(await countBadge.innerText()), oldCount);
    await library.getByRole('button', { name: 'Добавить правило', exact: true }).click();
    await baseInput.fill('utility belt');
    assert.equal(await create.isEnabled(), true);
    await form.locator('#rule-title').fill('Изоляционный тест');
    await form.getByRole('radio', { name: /Скрывать/u }).check();
    await create.click();
    await form.waitFor({ state: 'hidden' });
    await page.waitForFunction(expected => Number(document.querySelector('.library-mode button small')?.textContent) === expected, oldCount + 1);
    assert.match(await results.locator('.rule-row.chosen').innerText(), /Utility Belt/u);
    assert.match(await results.locator('.rule-row.chosen').innerText(), /Своё правило/u);
    await library.getByRole('button', { name: 'Удалить выбранное правило' }).click();
    const confirm = page.getByRole('dialog').filter({ hasText: 'Удалить правило' });

    assert.match(await confirm.innerText(), /№1.*Utility Belt/u);
    await confirm.getByRole('button', { name: 'Отмена' }).click();
    assert.equal(Number(await countBadge.innerText()), oldCount + 1);
    await library.getByRole('button', { name: 'Удалить выбранное правило' }).click();
    await confirm.getByRole('button', { name: 'Удалить правило', exact: true }).click();
    await page.waitForFunction(expected => Number(document.querySelector('.library-mode button small')?.textContent) === expected, oldCount);
    await library.getByRole('button', { name: /Правила/u }).first().click();
    const fullyVisible = () => library.evaluate(node => {
      const list = node.querySelector('.rules-list')!;
      const bounds = list.getBoundingClientRect();

      return [...list.querySelectorAll('.rule-row')].filter(row => {
        const rect = row.getBoundingClientRect();

        return rect.top >= bounds.top - 1 && rect.bottom <= Math.min(bounds.bottom, innerHeight) + 1;
      }).length;
    });

    assert.ok(await fullyVisible() >= 6, 'at least six rules visible at 1440×900');
    assert.ok(await library.evaluate(node => node.scrollHeight <= node.clientHeight + 2), 'sidebar is not a nested scroll container');
    await page.setViewportSize({ width: 390, height: 844 });
    // Open the library regardless of the new numbered navigation wording.
    await page.locator('.workspace-nav button').first().click();
    await library.waitFor();
    assert.ok(await library.evaluate(node => node.getBoundingClientRect().width <= innerWidth + 1));
    assert.ok(await library.getByRole('button', { name: 'Добавить правило', exact: true }).evaluate(node => node.getBoundingClientRect().height >= 44));
    assert.ok(await fullyVisible() >= 4, 'at least four rules visible at 390×844');
    await categories.click();
    await library.locator('#library-mechanics').waitFor();
    assert.ok(await library.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
  } finally {
    await context.close();
  }
});
