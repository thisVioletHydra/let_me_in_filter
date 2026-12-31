import type { Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { slug } from '#shared/catalog/slug.ts';

import assert from 'node:assert/strict';
import process from 'node:process';
import nodeTest from 'node:test';

// Every section shares one frame: the menu, the header and the title must not move between them.
// Needs an installed Chrome, or CHROME_PATH pointing at any Chromium build.
const sections = 'Все предметы,Избранное,Уникальные,Базы под крафт,Алмазные самоцветы,Лишние дырки,Таблички,Уровни карт,Кольцо Кулемака,Алмаз суверена,Стратегии фарма,Валюта,Экипировка'.split(',');
const server = await createServer({ server: { port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

nodeTest.before(async () => {
  await server.listen();
});
nodeTest.after(async () => {
  await browser.close();
  await server.close();
});

async function frame(page: Page, section: string, width: number): Promise<string> {
  await page.goto(`${server.resolvedUrls!.local[0]}${slug(section)}`);
  await page.reload();
  // The magic bases title sits to the right of their own sidebar on wide screens.
  const title = page.locator('.catalog .page-head h1:visible').first();
  await title.waitFor();
  await page.evaluate(() => document.fonts.ready);

  return page.evaluate(({ skipLeft }) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const menu = box(document.querySelector('.shelf')!);
    const header = box(document.querySelector('.topbar')!);
    const heading = [...document.querySelectorAll('.catalog .page-head h1')].find((element) => element.checkVisibility())!;
    const style = getComputedStyle(heading);

    return JSON.stringify({
      menu: menu.width,
      header: [header.left, header.top, header.width, header.height],
      title: [skipLeft ? 'sidebar' : box(heading).left, box(heading).top, style.fontSize, style.fontWeight],
    });
  }, { skipLeft: section === 'Базы под крафт' && width >= 1280 });
}

async function checkFrame(width: number): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height: 950 } });
  const expected = JSON.parse(await frame(page, sections[0], width));

  for (const section of sections.slice(1)) {
    const actual = JSON.parse(await frame(page, section, width));
    if (actual.title[0] === 'sidebar')
      actual.title[0] = expected.title[0];

    assert.deepEqual(actual, expected, section);
  }

  await page.close();
}

nodeTest.describe('frame', { concurrency: 3 }, () => {
  for (const width of [1728, 1280, 1024])
    nodeTest(`one frame for every section at ${width}px`, () => checkFrame(width));
});

// The item card stands beside the grid, or covers it with its own background on narrow screens.
// It must never lie underneath: that is what zeroing the grid margin once did.
const catalogs = 'Все предметы,Избранное,Недавние,Уникальные,Карты и ключи,Валюта,Механики и награды,Материалы,Камни'.split(',');

async function cardState(page: Page): Promise<string> {
  return page.evaluate(() => {
    const unique = document.querySelector('.uniques');
    const grid = document.querySelector(unique ? '.uniques .ranking' : '.collection')!;
    const card = document.querySelector(unique ? '.uniques aside' : 'aside.detail');
    if (card === null || card.checkVisibility({ visibilityProperty: true }) === false)
      return 'closed';

    const area = card.getBoundingClientRect();
    const tiles = grid.getBoundingClientRect();
    if (area.left >= tiles.right - 1)
      return 'beside';

    // Every point of the card must hit the card, not a tile painted over it.
    const onTop = [0.2, 0.5, 0.8].every((part) => card.contains(document.elementFromPoint(area.left + area.width * part, area.top + area.height * part)));
    const opaque = getComputedStyle(card).backgroundColor !== 'rgba(0, 0, 0, 0)';

    return onTop && opaque ? 'over' : 'broken';
  });
}

async function checkCard(width: number): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height: 950 } });
  await page.addInitScript(`localStorage.setItem('loot.favorites', '["Divine Orb","Chaos Orb"]'); localStorage.setItem('loot.recent', '["Divine Orb","Chaos Orb"]');`);
  const wide = width > 1120;

  for (const section of catalogs) {
    await page.goto(`${server.resolvedUrls!.local[0]}${slug(section)}`);
    if (section === 'Все предметы')
      await page.waitForURL(server.resolvedUrls!.local[0]);

    await page.reload();
    const unique = section === 'Уникальные';
    const tiles = page.locator(unique ? '.uniques .entry' : '.tiles button');
    await tiles.first().waitFor();

    for (const view of unique ? ['grid'] : ['Сетка', 'Список']) {
      const label = `${section}, ${view}`;
      if (unique === false)
        await page.locator(`.views button[aria-label="${view}"]`).click({ timeout: 3000 }).catch(async (error) => {
          await page.screenshot({ path: `/tmp/tabtest/fail-${width}.png` });

          throw new Error(label, { cause: error });
        });

      // On wide screens the card column is always there; narrow ones open it on demand.
      if (wide === false)
        assert.equal(await cardState(page), 'closed', label);

      await tiles.first().click();
      const state = await cardState(page);
      assert.ok(wide ? state === 'beside' : state === 'over' || state === 'beside', `${label}: ${state}`);
      if (wide === false && state === 'over')
        await page.locator(unique ? '.uniques aside .back' : '.detail .back').click();
    }
  }

  await page.close();
}

nodeTest.describe('item card', { concurrency: 4 }, () => {
  for (const width of [1728, 1280, 1024, 390])
    nodeTest(`item card never lies under the grid at ${width}px`, () => checkCard(width));
});

// This broke once: a second click on the open menu entry dropped the choice and showed the whole group.
nodeTest('a second click on the open subcategory keeps it, the breadcrumb opens it', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 } });
  await page.goto(server.resolvedUrls!.local[0]);
  await page.locator('.shelf > button', { hasText: 'Валюта' }).click();
  const entry = page.locator('.shelf .subgroups button', { hasText: 'Обмен и редкости' });
  await entry.click();
  const address = page.url();
  await entry.click();
  assert.equal(await entry.getAttribute('aria-pressed'), 'true');
  assert.equal(page.url(), address);

  await page.locator('.shelf button[data-tip="Все предметы"]').click();
  await page.locator('.lookup input').fill('divine orb');
  await page.locator('.tiles button[data-peek="Divine Orb"]').click();
  await page.locator('.detail .crumbs a').last().click();
  await page.waitForURL(address);
  assert.equal(await page.locator('.detail h1 [lang=en]').textContent(), 'Divine Orb');
  await page.close();
});

nodeTest('moving through the menu clears the search', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 } });
  await page.goto(server.resolvedUrls!.local[0]);
  const menu = (name: string) => page.locator('.shelf > button, .shelf .catalog-pair > button', { hasText: name });
  const search = page.locator('.lookup input');
  await page.locator('.shelf button[data-tip="Все предметы"]').click();
  await search.fill('chaos');
  await menu('Валюта').click();
  assert.equal(await search.inputValue(), '');
  await search.fill('chaos');
  await page.locator('.shelf .subgroups button', { hasText: 'Обмен и редкости' }).click();
  assert.equal(await search.inputValue(), '');

  await menu('Уникальные').click();
  const uniques = page.getByLabel('Поиск уникальных предметов');
  await uniques.fill('belt');
  await page.locator('.shelf button[data-tip="Все предметы"]').click();
  await menu('Уникальные').click();
  await uniques.waitFor();
  assert.equal(await uniques.inputValue(), '');
  await page.close();
});

nodeTest('a second click on the farm strategies returns to their list', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 } });
  await page.goto(server.resolvedUrls!.local[0]);
  const menu = page.locator('.shelf > button', { hasText: 'Стратегии фарма' });
  await menu.click();
  await page.locator('.farm-guides .tile').first().click();
  await page.locator('.farm-guides .reader').waitFor();
  await menu.click();
  await page.locator('.farm-guides .gallery').waitFor();
  await page.locator('.farm-guides').evaluate((view) => view.scrollTo(0, 9999));
  await menu.click();
  assert.equal(await page.locator('.farm-guides').evaluate((view) => view.scrollTop), 0);
  await page.close();
});

nodeTest('section and item addresses open directly, old # links move to them, Back works', async () => {
  const page = await browser.newPage({ viewport: { width: 1728, height: 950 } });
  const root = server.resolvedUrls!.local[0];
  const title = page.locator('.detail h1 [lang=en]');
  const open = async (address: string, expected: string) => {
    await page.goto(root + address);
    await page.waitForURL(root + expected);
  };

  await open('item/divine-orb', 'item/divine-orb');
  assert.equal(await title.textContent(), 'Divine Orb');
  await open('#group=vse-predmety&item=Chaos+Orb', 'item/chaos-orb');
  assert.equal(await title.textContent(), 'Chaos Orb');
  await open('#group=%D0%92%D0%B0%D0%BB%D1%8E%D1%82%D0%B0', 'currency');
  await open('#group=strategii-farma&category=delirium-3', 'farm/delirium/2');
  await page.locator('.farm-guides .reader').waitFor();
  await page.reload();
  await page.locator('.farm-guides .reader').waitFor();
  await open('craft', 'craft');

  await page.locator('.shelf button[data-tip="Все предметы"]').click();
  await page.waitForURL(root);
  await page.locator('.shelf .catalog-pair > button', { hasText: 'Уникальные' }).click();
  await page.locator('.uniques .entry').nth(2).click();
  await page.waitForURL(`${root}uniques/item/**`);
  const address = page.url();
  const name = await page.locator('.uniques aside h1 [lang=en]').textContent();
  await page.reload();
  await page.locator('.uniques aside h1 [lang=en]').waitFor();
  assert.equal(page.url(), address);
  assert.equal(await page.locator('.uniques aside h1 [lang=en]').textContent(), name);
  await page.goBack();
  await page.waitForURL(root);
  await page.close();
});

nodeTest('first visit and section navigation on a phone', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 820 }, hasTouch: true });
  const root = server.resolvedUrls!.local[0];

  try {
    await page.goto(root);
    await page.locator('.home h1').waitFor();
    await page.getByRole('button', { name: 'Открыть каталог', exact: true }).tap();
    await page.waitForURL(root);
    const sections = page.getByRole('button', { name: 'Разделы', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Разделы' });

    for (const name of ['Уникальные', 'Стратегии фарма']) {
      await sections.tap();
      await dialog.getByRole('button', { name, exact: true }).tap();
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForURL(root + slug(name));
    }

    await page.goto(root);
    await page.waitForURL(root + slug('Стратегии фарма'));
    await sections.tap();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  } finally {
    await page.close();
  }
});

nodeTest('phone header shows online filter and More, keeps downloads in menu and hides market strip', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ru-RU' });

  try {
    await page.goto(server.resolvedUrls!.local[0] + 'waystones');
    await page.locator('.catalog .page-head h1:visible').first().waitFor();

    const more = page.getByRole('button', { name: 'Ещё', exact: true });
    const header = page.locator('.topbar');
    const expedition = page.getByRole('link', { name: 'Скачать «Экспедицию» для Windows', exact: true });
    assert.equal(await header.getByRole('link', { name: 'Онлайн-фильтр' }).isVisible(), true);
    assert.equal(await more.isVisible(), true);
    assert.equal(await expedition.count(), 0);
    assert.equal(await header.locator('.market-rates').isVisible(), false);
    assert.ok(await header.evaluate(element => element.clientHeight < 80));

    await more.tap();
    assert.equal(await expedition.count(), 1);
    assert.equal(await expedition.getAttribute('href'), await header.locator('.app-link').getAttribute('href'));
    assert.equal(await page.getByRole('button', { name: /^(Скачать \.filter|Экспорт)$/ }).count(), 1);

    await page.keyboard.press('Escape');
    assert.equal(await header.locator('#header-menu').isVisible(), false);
    assert.equal(await more.evaluate(button => button === document.activeElement), true);
  } finally {
    await page.close();
  }
});
