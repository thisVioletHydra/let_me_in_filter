import type { Browser, Page } from 'playwright-core';

import { chromium } from 'playwright-core';

import fsPromises from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

// Opens every section of the built site before it is published: `pnpm check:smoke` after `pnpm build --mode pages`.
// The files are served straight from dist/ and outside requests are blocked, so a slow third party cannot fail it.
const base = 'http://smoke.test/let_me_in_filter/';
const sections = ['Все предметы', 'Избранное', 'Недавние', 'Уникальные', 'Магические базы', 'Diamond Jewels', 'Лишние дырки', 'Таблички', 'Уровни карт', 'Кольцо Кулемака', 'Алмаз суверена', 'Стратегии фарма', 'Метрики', 'Валюта', 'Экипировка'];
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

async function serve(page: Page, problems: string[]): Promise<void> {
  await page.route('**/*', async (route) => {
    const { href, pathname } = new URL(route.request().url());
    if (!href.startsWith(base))
      return route.abort();

    const relative = decodeURIComponent(pathname.slice(new URL(base).pathname.length)) || 'index.html';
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
  const problems: string[] = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  let current = 'start';
  page.on('pageerror', (error) => problems.push(`${current}: ${error.message}`));
  await serve(page, problems);

  try {
    for (const section of sections) {
      current = section;
      await page.goto(`${base}#group=${encodeURIComponent(section)}`);
      await page.reload();
      await page.locator('.catalog .page-head h1:visible').first().waitFor({ timeout: 15_000 });
      await page.waitForTimeout(300);
    }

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
