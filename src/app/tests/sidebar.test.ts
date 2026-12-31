import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

nodeTest('sidebar groups crafting, builds, progression and community alike on desktop and phone', async () => {
  const headings = ['Главное', 'Билды', 'Крафт', 'Фарм и прогресс', 'Категории предметов', 'Предметы и фильтр', 'Сообщество', 'Данные'];
  const expected = {
    'Главное': ['Мастерская', 'Стратегии фарма', 'Новости', 'Уникальные', 'Все предметы', 'Настроить лут-фильтр'],
    'Билды': ['Стоимость билда'],
    'Крафт': ['Базы под крафт', 'Смазка амулетов', 'Алмазные самоцветы', 'Сфера удачи', 'Кольцо Кулемака', 'Алмаз суверена', 'Правила крафта'],
    'Фарм и прогресс': ['Таблички', 'Путевые камни', 'Награды кампании', 'Получить 100 лвл'],
    'Предметы и фильтр': ['Камни умений', 'Лишние дырки', 'Что скрыто на картах'],
    'Сообщество': ['Секреты PoE'],
    'Данные': ['Метрики', 'English'],
  };

  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'ru-RU' });

    try {
      await page.goto(server.resolvedUrls!.local[0] + 'home');
      await page.locator('.home h1').waitFor();
      if (width < 800)
        await page.getByRole('button', { name: 'Разделы', exact: true }).click();

      const shelf = page.locator('.shelf:visible');
      await shelf.waitFor();
      assert.deepEqual(await shelf.locator('h3').allTextContents(), headings);
      const groups = await shelf.evaluate(element => {
        const result: Record<string, string[]> = {};
        let heading = '';

        for (const child of element.children) {
          if (child.matches('h3')) {
            heading = child.textContent?.trim() ?? '';
            result[heading] = [];
          } else if (heading && child.matches('button')) {
            result[heading]?.push(child.textContent?.trim() ?? '');
          }
        }

        return result;
      });

      for (const [heading, entries] of Object.entries(expected))
        assert.deepEqual(groups[heading], entries);

      const primary = shelf.locator(':scope > button').first();
      assert.equal((await primary.textContent())?.trim(), 'Мастерская');
      const allItems = shelf.locator(':scope > button').nth(4);
      assert.equal((await allItems.textContent())?.trim(), 'Все предметы');
      assert.ok(await allItems.evaluate(button => button.getBoundingClientRect().bottom <= innerHeight));

      const diamond = shelf.getByRole('button', { name: 'Алмазные самоцветы', exact: true });
      assert.match(await diamond.locator('img').getAttribute('src') ?? '', /jewels\/Diamond\.webp$/u);
      await shelf.getByRole('button', { name: 'Награды кампании', exact: true }).click();
      await page.waitForURL(server.resolvedUrls!.local[0] + 'campaign-rewards');
      if (width < 800)
        await page.getByRole('button', { name: 'Разделы', exact: true }).click();

      await shelf.getByRole('button', { name: 'Путевые камни', exact: true }).click();
      await page.waitForURL(server.resolvedUrls!.local[0] + 'waystones');
    } finally {
      await page.close();
    }
  }
});
