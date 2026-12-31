import type { Browser, Page } from 'playwright-core';

import { chromium } from 'playwright-core';
import { slug } from '#shared/catalog/slug.ts';

import fsPromises from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

// Opens every section of the built site before it is published: `pnpm check:smoke` after `pnpm build --mode pages`.
// The files are served straight from dist/ and outside requests are blocked, so a slow third party cannot fail it.
const base = 'http://smoke.test/let_me_in_filter/';
const sections = ['Новости', 'Секреты PoE', 'Стоимость билда', 'Все предметы', 'Избранное', 'Недавние', 'Уникальные', 'Базы под крафт', 'Алмазные самоцветы', 'Лишние дырки', 'Таблички', 'Камни умений', 'Смазка амулетов', 'Уровни карт', 'Путевые камни', 'Награды кампании', 'Кольцо Кулемака', 'Алмаз суверена', 'Стратегии фарма', 'Получить 100 лвл', 'Крафт', 'Метрики', 'Правила крафта', 'Валюта', 'Экипировка'];
// Ссылки прежнего вида с # уже разосланы: каждая должна открыть свой раздел по новому адресу.
const oldLinks = [
  ['#group=strategii-farma&category=delirium-3', 'farm/delirium/2'],
  ['#group=unikalnye', 'uniques'],
  // Адреса на транслите тоже разосланы.
  ['glavnaya', 'home'],
  ['kamni-umeniy/spirit', 'skill-gems/spirit'],
  ['#craft', 'craft'],
];
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

async function serve(page: Page, problems: string[]): Promise<void> {
  await page.route('**/*', async (route) => {
    const { href, pathname } = new URL(route.request().url());
    if (!href.startsWith(base))
      return route.abort();

    const relative = decodeURIComponent(pathname.slice(new URL(base).pathname.length)) || 'index.html';
    // GitHub Pages serves static directories before falling back to the SPA.
    if (path.extname(relative) === '') {
      const file = path.join('dist', relative, 'index.html');
      const body = await fsPromises.readFile(file).catch(() => undefined);
      if (body)
        return route.fulfill({ status: 200, contentType: 'text/html', body });

      return route.fulfill({ status: 404, contentType: 'text/html', body: await fsPromises.readFile(path.join('dist', '404.html')) });
    }

    try {
      const body = await fsPromises.readFile(path.join('dist', relative));

      return await route.fulfill({ body, contentType: types[path.extname(relative)] ?? 'application/octet-stream' });
    } catch {
      // A missing picture is not worth holding back fresh prices; missing code or data is.
      if (/\.(?:js|css|json)$/u.test(relative))
        problems.push(`missing ${relative}`);

      return route.fulfill({ status: 404 });
    }
  });
}

async function visit(browser: Browser): Promise<string[]> {
  const results = await Promise.all([visitRussian(browser), visitEnglish(browser)]);

  return results.flat();
}

async function visitEnglish(browser: Browser): Promise<string[]> {
  const problems: string[] = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block', locale: 'en-US', userAgent: 'Mozilla/5.0 smoke' });
  let current = 'английская версия';
  try {
    const visitor = await context.newPage();
    visitor.on('pageerror', (error) => problems.push(`en: ${error.message}`));
    await serve(visitor, problems);

    for (const section of sections) {
      current = `en/${slug(section)}`;
      await visitor.goto(`${base}${slug(section)}`);
      await visitor.waitForURL(`${base}en/**`, { timeout: 15_000 });
      await visitor.locator('.catalog .page-head h1:visible').first().waitFor({ timeout: 15_000 });
      await visitor.waitForTimeout(300);
      // Russian that a visitor can see; regex boxes for the Russian game client stay as they are.
      const russian = await visitor.evaluate(() => document.body.innerText.split('\n')
        .filter((line) => /[А-Яа-яЁё]/u.test(line) && !line.includes('"') && line.trim() !== 'Русский'));
      if (russian.length)
        console.log(`::warning::${current}: without translation: ${russian.slice(0, 5).join(' | ')}`);
    }
  } catch (error) {
    problems.push(`${current}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
  } finally {
    await context.close();
  }

  return problems;
}

async function visitRussian(browser: Browser): Promise<string[]> {
  const problems: string[] = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block', locale: 'ru-RU' });
  const page = await context.newPage();
  let current = 'start';
  page.on('pageerror', (error) => problems.push(`${current}: ${error.message}`));
  await serve(page, problems);

  try {
    for (const [route, name] of [['craft/dueling-wand/', 'Dueling Wand'], ['uniques/item/headhunter-heavy-belt/', 'Headhunter']]) {
      current = route;
      const response = await page.goto(base + route);
      if (response?.status() !== 200 || !(await page.title()).includes(name))
        throw new Error('Missing static page or title');

      await page.waitForFunction(text => document.querySelector('#app[data-v-app]') && document.body.innerText.includes(text), name, { timeout: 15_000 });
    }

    for (const section of sections) {
      current = section;
      await page.goto(`${base}${slug(section)}`);
      await page.locator('.catalog .page-head h1:visible').first().waitFor({ timeout: 15_000 });
      if (section === 'Крафт') {
        await page.locator('.emulator .base .open').click();
        const preview = page.locator('dialog[open] .tiles .thumbnail img').first();
        await preview.evaluate(async (image) => {
          if (!(image instanceof HTMLImageElement) || !image.style.transform)
            throw new Error('Missing base thumbnail transform');

          await image.decode();
        });
        const picker = page.locator('dialog[open]');

        for (const label of ['Shield', 'Armour', 'Two Hand Axe', 'Shield', 'Armour', 'Two Hand Axe'])
          await picker.locator(label === 'Armour' ? `[data-kind="${label}"]` : `[data-class="${label}"]`).click();

        if (await picker.locator('.tiles').getByText('Runemastered Venerable Defender', { exact: true }).count())
          throw new Error('Shield remained in the axe list after filtering');

        await page.keyboard.press('Escape');
      }

      if (section === 'Лишние дырки') {
        const tiles = page.locator('.sockets .tile img');
        await tiles.first().evaluate(image => (image as HTMLImageElement).decode());
        const urls = await tiles.evaluateAll(nodes => [...new Set(nodes.map(node => node.getAttribute('src')))]);
        if (urls.length !== 1 || !urls[0]?.startsWith('/let_me_in_filter/graphics/extra-sockets-'))
          throw new Error('Expected a shared local sprite for socket bases');
      }

      if (section === 'Смазка амулетов') {
        await page.locator('#boot').waitFor({ state: 'detached', timeout: 5000 });
        await page.locator('.altar .tree').evaluate(image => (image as HTMLImageElement).decode());
        const images = page.locator('.anoint-page .sheet-icon img');
        const sources = await images.evaluateAll(nodes => new Set(nodes.map(node => node.getAttribute('src'))).size);
        if (sources === 0 || sources > 8)
          throw new Error(`Unexpected number of anoint sheets: ${sources}`);

        await page.locator('.emotions .sheet-icon img').first().evaluate(image => (image as HTMLImageElement).decode());
      }

      await page.waitForTimeout(300);
    }

    for (const [from, to] of oldLinks) {
      current = from;
      await page.goto(`${base}${from}`);
      await page.reload();
      await page.waitForURL(`${base}${to}`, { timeout: 15_000 });
    }

    current = 'главная';
    await page.getByRole('button', { name: 'Loot Studio' }).click();
    await page.waitForURL(`${base}${slug('Главная')}`, { timeout: 15_000 });
    await page.locator('.catalog .home h1').waitFor({ timeout: 15_000 });

    current = 'проверка обновления';
    const release = page.waitForResponse(`${base}release.json?*`, { timeout: 5000 });
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const metadata = await (await release).text();
    const hash = await page.locator('.shelf .version a').textContent({ timeout: 5000 });
    if (!hash || !metadata.includes(JSON.stringify(hash)))
      throw new Error('Published release does not match the running build');

    current = 'редактор';
    await page.getByRole('button', { name: 'Меню', exact: true }).click();
    await page.getByRole('button', { name: 'Редактор-конструктор' }).click();
    await page.locator('main.workspace').waitFor({ timeout: 15_000 });
  } catch (error) {
    problems.push(`${current}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
  }

  await context.close();

  return problems;
}

async function launch(): Promise<Browser | undefined> {
  try {
    return await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  } catch (error) {
    // No browser on the runner says nothing about the site.
    console.log(`::warning::Smoke check skipped: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);

    return undefined;
  }
}

const browser = await launch();
if (browser) {
  let problems = await visit(browser);
  // One retry, so a single hiccup of the runner does not stop the price update.
  if (problems.length)
    problems = await visit(browser);

  await browser.close();
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Smoke check: ${sections.length} sections and the editor open without errors.`);
  }
}
