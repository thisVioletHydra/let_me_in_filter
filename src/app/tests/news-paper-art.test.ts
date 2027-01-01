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

for (const [width, locale] of [[390, 'ru-RU'], [1440, 'en-US']] as const) {
  void test('gazette uses a decoded raster paper illustration beyond the old masthead at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale, reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      await page.goto(server.resolvedUrls!.local[0]! + (locale === 'en-US' ? 'en/news' : 'news'));
      const paper = page.locator('.gazette-paper');
      await paper.waitFor();
      const art = await paper.evaluate(async root => {
        const assets = new Set<string>();
        const add = (url: string) => {
          const absolute = new URL(url, document.baseURI);

          if (/\.(?:webp|avif|png|jpe?g)$/iu.test(absolute.pathname) && !/\/(?:unique-icons|item-icons)\/|\/news-newspaper\.webp$/iu.test(absolute.pathname))
            assets.add(absolute.href);
        };
        const nodes = [root, ...root.querySelectorAll('*')].filter(node => !node.closest('.engraving, .masthead, article[inert]'));

        for (const node of nodes) {
          const box = node.getBoundingClientRect();
          if (box.width === 0 || box.height === 0)
            continue;

          if (node instanceof HTMLImageElement)
            add(node.currentSrc || node.src);

          for (const pseudo of [null, '::before', '::after']) {
            const style = getComputedStyle(node, pseudo);

            for (const property of [style.backgroundImage, style.borderImageSource, style.maskImage, style.content]) {
              for (const match of property.matchAll(/url\(["']?([^"')]+)["']?\)/gu))
                add(match[1]!);
            }
          }
        }

        return Promise.all([...assets].map(async src => {
          const image = new Image();
          image.src = src;
          await image.decode().catch(() => undefined);

          return { src, width: image.naturalWidth, height: image.naturalHeight };
        }));
      });
      assert.ok(art.some(image => image.width >= 256 && image.height >= 256), 'No decoded illustrated paper outside the old masthead: ' + JSON.stringify(art));
      assert.ok(await paper.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.equal(await paper.evaluate(node => node.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity).length), 0, 'respect reduced motion');
    } finally {
      await page.close();
    }
  });

  void test('editorial sources, verified statuses and article picker survive the artwork at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale, reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      await page.goto(server.resolvedUrls!.local[0]! + (locale === 'en-US' ? 'en/news' : 'news'));
      const paper = page.locator('.gazette-paper');
      await paper.waitFor();
      const picker = paper.getByRole('combobox');
      const ids = ['echo-of-kalandra', 'missing-uniques', 'eye-of-the-dreamer', 'requiem-research', 'gatecrasher-research'];
      const count = await picker.locator('option').count();
      const seen = new Set<string>();
      assert.ok(count >= ids.length + 1);

      for (let position = 0; position < count; position++) {
        await picker.selectOption({ index: position });
        const article = paper.locator('article:not([inert])');
        await article.waitFor();
        const id = await article.getAttribute('data-secret');
        assert.ok(id && !seen.has(id));
        seen.add(id);
        const status = await article.locator('.news-status').innerText();
        const links = await article.locator('.factbox a').evaluateAll(nodes => nodes.map(node => ({ href: (node as HTMLAnchorElement).href, rel: (node as HTMLAnchorElement).rel })));
        assert.ok(links.length > 0);
        assert.ok(links.every(link => link.href.startsWith('https://') && link.rel.includes('noopener')));
        assert.ok((await article.locator('.standfirst').innerText()).length > 30);
        assert.ok(await article.locator('.story-end a').getAttribute('href'));
        if (id === 'echo-of-kalandra')
          assert.match(status, /официально отключено|officially disabled/iu);
        else if (id === 'gatecrasher-research')
          assert.match(status, /патчем 1.0.1|patch 1.0.1/iu);
        else if (ids.includes(id))
          assert.match(status, /неподтверждённая|unverified/iu);

        assert.ok(await article.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
      }

      assert.ok(ids.every(id => seen.has(id)));
      assert.equal(await paper.locator('article').count(), count);
      assert.match(await paper.innerText(), /автообновление не подключено|automatic updates not connected/iu);
    } finally {
      await page.close();
    }
  });

  void test('new issue features the Absent Amulet with evidence, readable prices and a working permalink at ' + width, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale, reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      await page.goto(server.resolvedUrls!.local[0]! + (locale === 'en-US' ? 'en/news' : 'news'));
      const story = page.locator('.gazette-paper article:not([inert])');
      await story.waitFor();
      const content = await story.innerText();
      assert.equal(await story.getAttribute('data-secret'), 'absent-amulet');
      assert.match(content, /Absent Amulet/iu);
      assert.match(content, /Cast on Elemental Ailment|[Сс]тихийн[а-яё]* состояни/iu);
      assert.match(content, /100(?:\s| )*(?:Spirit|[Дд]ух)/iu);
      const sourceUrls = await story.locator('.factbox a').evaluateAll(nodes => nodes.map(node => (node as HTMLAnchorElement).href));
      assert.ok(sourceUrls.some(url => /^https:\/\/(?:www\.)?reddit\.com\/r\/PathOfExile2\/comments\/1yyhmni(?:\/|$)/iu.test(url)));
      assert.ok(sourceUrls.some(url => /^https:\/\/poe2db\.tw\/(?:[a-z]+\/)?Absent_Amulet(?:[#/?]|$)/iu.test(url)));
      assert.ok(sourceUrls.some(url => /^https:\/\/(?:www\.)?pathofexile2\.com\/trade\/search\/poe2\//iu.test(url)), 'link to the official trade search');
      assert.match(content, /2027|02\.01|январ|Jan/iu, 'dated evidence');
      assert.match(content, /80/u, 'live ask is not the reported 129 div sale');
      const lines = content.split(/(?<=[.!?])\s+|\n/u);
      assert.ok(lines.some(line => /129/u.test(line) && /продав|автор|игрок|seller|author|poster|player|report/iu.test(line)), 'attribute reported sale');
      assert.ok(lines.some(line => /200/u.test(line) && /225/u.test(line) && /комментар|комментат|оцен|просил|comment|asking|estim|list/iu.test(line)), 'attribute approximate market claims');
      assert.match(content, /не (?:подтвержд|гарант|провер|доказ|цен[аы] сдел|рыночн)|нет подтверж|not (?:a |an |independently )?(?:confirm|verif|guarantee|sale|market)|unverified|unconfirmed|no confirmed/iu);
      const image = story.locator('.engraving img').first();
      await image.scrollIntoViewIfNeeded();
      assert.ok(await image.evaluate(async node => {
        const img = node as HTMLImageElement;
        await img.decode();

        return img.naturalWidth > 0 && img.naturalHeight > 0;
      }));
      const id = await story.getAttribute('data-secret');
      const link = await story.locator('.story-end a').getAttribute('href');
      assert.ok(id && link);
      await page.goto(new URL(link, page.url()).href);
      await story.waitFor();
      assert.equal(await story.getAttribute('data-secret'), id);
    } finally {
      await page.close();
    }
  });
}
