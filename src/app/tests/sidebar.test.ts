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
  const headings = ['Главное', 'Предметы', 'Билды', 'Крафт', 'Фарм и прогресс', 'Категории предметов', 'Предметы и фильтр', 'Данные'];
  const expected = {
    'Главное': ['Сплетни', 'Мастерская', 'Стратегии фарма', 'Секреты PoE'],
    'Предметы': ['Все', 'Уникальные'],
    'Билды': ['Стоимость билда'],
    'Крафт': ['Базы под крафт', 'Смазка амулетов', 'Алмазные самоцветы', 'Сфера удачи', 'Кольцо Кулемака', 'Алмаз суверена', 'Правила крафта'],
    'Фарм и прогресс': ['Таблички', 'Путевые камни', 'Награды кампании', 'Получить 100 лвл'],
    'Предметы и фильтр': ['Камни умений', 'Лишние дырки', 'Что скрыто на картах'],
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
          } else if (heading && child.matches('.catalog-pair')) {
            result[heading]?.push(...[...child.querySelectorAll('button')].map(button => button.textContent?.trim() ?? ''));
          }
        }

        return result;
      });

      for (const [heading, entries] of Object.entries(expected))
        assert.deepEqual(groups[heading], entries);

      const pair = shelf.locator('.catalog-pair');
      const allItems = pair.getByRole('button', { name: 'Все', exact: true });
      const uniques = pair.getByRole('button', { name: 'Уникальные', exact: true });
      const boxes = await pair.locator('button').evaluateAll(buttons => buttons.map(button => {
        const box = button.getBoundingClientRect();

        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, height: box.height, fits: button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight };
      }));
      assert.equal(await allItems.count(), 1);
      assert.equal(await uniques.count(), 1);
      assert.ok(boxes[0]!.right <= boxes[1]!.left);
      assert.equal(boxes[0]!.top, boxes[1]!.top);
      assert.ok(boxes.every(box => box.bottom <= 900 && box.fits));
      if (width > 800) {
        assert.ok(boxes.every(box => box.height >= 32 && box.height <= 34), 'desktop segments should be compact, 32–34px tall');
        assert.ok(await pair.evaluate(element => element.getBoundingClientRect().height < 44), 'desktop frame should be under 44px');
      } else {
        assert.ok(boxes.every(box => box.height >= 44), 'both phone touch targets must stay at least 44px tall');
      }

      assert.equal(await shelf.locator('.quick button').count(), 2);
      assert.equal(await shelf.locator('.quick [data-tip="Все предметы"]').count(), 0);
      assert.equal(await shelf.getByRole('button', { name: 'Настроить лут-фильтр', exact: true }).count(), 0);

      const quickGroup = await shelf.locator('.quick').evaluate(quick => [...quick.parentElement!.querySelectorAll('h3')].filter(heading => Boolean(heading.compareDocumentPosition(quick) & Node.DOCUMENT_POSITION_FOLLOWING)).at(-1)?.textContent);
      assert.equal(quickGroup?.trim(), 'Предметы');
      const quickLabels = shelf.locator('.quick .shortcut-name');
      assert.deepEqual(await quickLabels.allTextContents(), ['Избранное', 'Недавние']);
      assert.ok(await quickLabels.evaluateAll(labels => labels.every(label => label.getBoundingClientRect().width > 0)));

      if (width === 1440) {
        const workshop = shelf.getByRole('button', { name: 'Мастерская', exact: true });
        await workshop.click();
        await page.waitForURL(server.resolvedUrls!.local[0] + 'crafting');
        assert.equal(await workshop.getAttribute('aria-pressed'), 'true');
        assert.equal(await workshop.evaluate(button => button.matches(':focus-visible')), false);

        // A keyboard user still sees a crisp focus indicator without the
        // large extra ring that interfered with the active selection.
        await page.keyboard.press('Tab');
        const farm = shelf.getByRole('button', { name: 'Стратегии фарма', exact: true });
        assert.equal(await farm.evaluate(button => button === document.activeElement), true);
        assert.equal(await farm.evaluate(button => getComputedStyle(button).outlineStyle), 'solid');
        assert.equal(await farm.evaluate(button => getComputedStyle(button).outlineOffset), '-2px');
      }

      const diamond = shelf.getByRole('button', { name: 'Алмазные самоцветы', exact: true });
      assert.match(await diamond.locator('img').getAttribute('src') ?? '', /jewels\/Diamond\.webp$/u);
      await shelf.getByRole('button', { name: 'Награды кампании', exact: true }).click();
      await page.waitForURL(server.resolvedUrls!.local[0] + 'campaign-rewards');
      if (width < 800)
        await page.getByRole('button', { name: 'Разделы', exact: true }).click();

      await shelf.getByRole('button', { name: 'Путевые камни', exact: true }).click();
      await page.waitForURL(server.resolvedUrls!.local[0] + 'waystones');

      if (width < 800)
        await page.getByRole('button', { name: 'Разделы', exact: true }).click();

      await shelf.getByRole('button', { name: 'Сплетни', exact: true }).click();
      await page.waitForURL(server.resolvedUrls!.local[0] + 'news');
      await page.getByRole('heading', { name: 'Сплетни', exact: true }).waitFor();
    } finally {
      await page.close();
    }
  }
});

for (const [width, english] of [[1440, false], [390, true]] as const) {
  nodeTest(`item group opens both catalogs and marks only the current one (${width}, ${english ? 'EN' : 'RU'})`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 844 }, locale: english ? 'en-US' : 'ru-RU' });
    const base = server.resolvedUrls!.local[0] + (english ? 'en/' : '');
    const shelf = page.locator('nav.shelf:visible');
    const all = shelf.getByRole('button', { name: english ? 'All' : 'Все', exact: true });
    const uniques = shelf.getByRole('button', { name: english ? 'Uniques' : 'Уникальные', exact: true });
    const openShelf = async () => {
      if (width < 800)
        await page.getByRole('button', { name: english ? 'Sections' : 'Разделы', exact: true }).click();

      await shelf.waitFor();
    };

    try {
      await page.goto(base + 'home');
      await page.locator('.home h1').waitFor();
      await openShelf();
      await shelf.getByRole('heading', { name: english ? 'Items' : 'Предметы', exact: true }).waitFor({ timeout: 5000 });
      assert.equal(await all.count(), 1);
      assert.equal(await uniques.count(), 1);
      assert.equal(await shelf.getByRole('button', { name: english ? 'All items' : 'Все предметы', exact: true }).count(), 0);

      await all.click();
      await page.waitForURL(base);
      await page.locator('.collection .tiles button').first().waitFor();
      await openShelf();
      assert.equal(await all.getAttribute('aria-pressed'), 'true');
      assert.equal(await uniques.getAttribute('aria-pressed'), 'false');

      await uniques.click();
      await page.waitForURL(base + 'uniques');
      await page.locator('.uniques .ranking .entry').first().waitFor();
      await openShelf();
      assert.equal(await all.getAttribute('aria-pressed'), 'false');
      assert.equal(await uniques.getAttribute('aria-pressed'), 'true');
    } finally {
      await page.close();
    }
  });
}
