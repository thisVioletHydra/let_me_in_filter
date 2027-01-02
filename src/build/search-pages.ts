import { craftGroup, craftPath, viewPath } from '#shared/catalog/catalog-route.ts';
import { slug } from '#shared/catalog/slug.ts';

import path from 'node:path';
import bases from '#features/craft-bases/data/magic-bases.json' with { type: 'json' };
import uniques from '#shared/data/uniques.json' with { type: 'json' };
import fsPromises from 'node:fs/promises';

const site = 'https://thisviolethydra.github.io/let_me_in_filter/';
const sections = {
  'Сплетни': 'Новости и расследования Path of Exile 2: официальные сообщения, зацепки и неподтверждённые версии.',
  'Секреты PoE': 'Скрытые рецепты и обмены уникальных предметов Path of Exile 2: пошаговые маршруты и подтверждённые истории.',
  'Стоимость билда': 'Составьте список покупок экипировки PoE 2 по экспорту PoB и оцените стоимость по снимку цен poe.ninja.',
  'Все предметы': 'Настройте лут-фильтр Path of Exile 2 по ценам poe.ninja. Найдите предмет, выберите подсветку и скачайте фильтр для игры.',
  'Главная': 'Обзор инструментов Loot Studio для Path of Exile 2. Выберите раздел для настройки фильтра, крафта или фарма.',
  'Уникальные': 'Сравните цены уникальных предметов PoE 2 в Divine Orb, их базовые типы и свойства.',
  [craftGroup]: 'Сравните затраты на крафт и ожидаемую цену продажи. Выберите базу, чтобы посмотреть рецепт и нужные свойства.',
  'Правила крафта': 'Правила крафта Path of Exile 2: сферы, эссенции, омены, кости и качество с пометкой, что проверено.',
  'Крафт': 'Мастерская крафта, эмулятор для PoE 2, помогает проверить последовательность действий и оценить расход валюты.',
  'Стратегии фарма': 'Сравните маршруты фарма в Path of Exile 2, затраты на подготовку и ожидаемый доход.',
  'Смазка амулетов': 'Подберите три эмоции Делириума для пассивного умения на амулете и проверьте их порядок и стоимость.',
  'Путевые камни': 'Составьте регулярное выражение для поиска путевых камней без нежелательных свойств карт.',
  'Таблички': 'Сравните свойства и цены табличек Предтеч. Соберите выражение для поиска в тайнике.',
  'Камни умений': 'Изучите камни умений и поддержки Path of Exile 2 и сравните их стоимость.',
  'Награды кампании': 'Проверьте награды за прохождение кампании Path of Exile 2.',
  'Уровни карт': 'Справочник по уровням карт в эндгейме Path of Exile 2.',
  'Валюта': 'Посмотрите стоимость валюты PoE 2 и настройте её отображение в лут-фильтре.',
  'Экипировка': 'Выберите базы экипировки для отображения в фильтре Path of Exile 2.',
  'Получить 100 лвл': 'Руководство по прокачке персонажа до 100 уровня в Path of Exile 2.',
  'Кольцо Кулемака': 'Справочник по свойствам кольца Grip of Kulemak в Path of Exile 2.',
  'Алмаз суверена': 'Справочник по самоцвету Алмаз суверена в Path of Exile 2.',
  'Алмазные самоцветы': 'Изучите свойства алмазных самоцветов в Path of Exile 2.',
  'Лишние дырки': 'Посмотрите варианты экипировки с дополнительными гнёздами в PoE 2.',
};
type Entry = { heading: string, description: string, lines: string[], links: Map<string, string> };

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function address(route: string, prefix: '' | 'en/' = ''): string {
  const root = site + prefix;

  return route === '/' ? root : root + route.slice(1) + '/';
}

function catalog(): Map<string, Entry> {
  const pages = new Map<string, Entry>();
  const menu = new Map<string, string>();

  for (const [name, description] of Object.entries(sections)) {
    const route = viewPath(name);
    const heading = route === '/' ? 'Лут-фильтр для Path of Exile 2' : name + ' в PoE 2';
    menu.set(route, name);
    pages.set(route, { heading, description, lines: [], links: new Map() });
  }

  for (const page of pages.values())
    page.links = new Map(menu);

  const rulesRoute = viewPath('Правила крафта');
  const graphRoute = viewPath('Правила крафта', 'contracts');
  pages.get(rulesRoute)?.links.set(graphRoute, 'Схема контрактов');
  pages.set(graphRoute, {
    heading: 'Схема контрактов крафта',
    description: 'Валюты PoE 2 в симуляторе: условия, изменения предмета, причины отказа и пробелы в правилах.',
    lines: [],
    links: new Map([[rulesRoute, 'Правила крафта']]),
  });

  const craft = pages.get(craftPath());
  const group = viewPath('Уникальные');
  const list = pages.get(group);
  if (!craft || !list)
    throw new Error('Missing catalog sections');

  for (const base of bases) {
    const route = craftPath(slug(base.base));
    craft.links.set(route, base.base);
    pages.set(route, {
      heading: 'Крафт ' + base.base + ' в PoE 2',
      description: base.ru + ' (' + base.base + '). Цель крафта — ' + base.target + '.',
      lines: [base.tip],
      links: new Map([[craftPath(), craft.heading], ['/', 'Лут-фильтр']]),
    });
  }

  for (const item of uniques.items) {
    const route = viewPath('Уникальные', '', item.name + ' ' + item.base);
    const price = item.price > 0 ? ' ≈ ' + item.price + ' Divine Orb' : '';
    const line = [item.variant, price, uniques.league, uniques.fetchedAt.slice(0, 10)].filter(Boolean).join(' · ');
    const existing = pages.get(route);
    if (existing) {
      existing.lines.push(line, ...item.mods);
      continue;
    }

    list.links.set(route, item.name + ' (' + item.base + ')');
    pages.set(route, {
      heading: item.name + ' — ' + item.base + ' в PoE 2',
      description: item.name + ' (' + item.base + '). ' + item.category + '. Свойства и цена в Path of Exile 2. ' + line,
      lines: [line, ...item.mods],
      links: new Map([[group, list.heading], ['/', 'Лут-фильтр']]),
    });
  }

  return pages;
}

// Те же адреса под /en/. Названия и описания разделов по-английски, предметы и так английские.
const englishSections: Record<string, [string, string]> = {
  'Сплетни': ['PoE 2 gossip', 'Path of Exile 2 news, investigations, official statements and unverified theories.'],
  'Секреты PoE': ['PoE 2 secrets', 'Hidden unique item exchanges in Path of Exile 2, with step-by-step routes and confirmed stories.'],
  'Стоимость билда': ['PoE 2 build cost', 'Create a shopping list from a PoB 2 export and estimate its cost with poe.ninja prices.'],
  'Все предметы': ['PoE 2 loot filter', 'A Path of Exile 2 loot filter tiered by poe.ninja prices. Find an item, set its highlight and download the filter.'],
  'Главная': ['Loot Studio for PoE 2', 'Loot filter, prices, crafting, tablets, gems and farming strategies for Path of Exile 2.'],
  'Уникальные': ['PoE 2 unique item prices', 'Compare Path of Exile 2 unique items: prices in Divine Orbs, base types and modifiers.'],
  [craftGroup]: ['PoE 2 crafting bases', 'Compare crafting costs with expected sale prices and see the recipe for each base.'],
  'Правила крафта': ['PoE 2 crafting rules', 'Orbs, essences, omens, bones and quality in Path of Exile 2, with what is verified.'],
  'Крафт': ['PoE 2 craft simulator', 'Emulate Path of Exile 2 crafting, check a sequence of steps and estimate currency spent.'],
  'Стратегии фарма': ['PoE 2 farming strategies', 'Farming routes in Path of Exile 2 with setup costs and expected income.'],
  'Смазка амулетов': ['PoE 2 amulet anoints', 'Pick three Delirium emotions for a passive on your amulet and check order and cost.'],
  'Путевые камни': ['PoE 2 waystone regex', 'Build a regex that hides waystones with unwanted map modifiers.'],
  'Таблички': ['PoE 2 tablet prices and regex', 'Precursor Tablet modifiers and prices, with a stash search regex.'],
  'Камни умений': ['PoE 2 skill gem prices', 'Path of Exile 2 skill and spirit gems compared by price.'],
  'Награды кампании': ['PoE 2 campaign rewards', 'A checklist of permanent Path of Exile 2 campaign rewards.'],
  'Уровни карт': ['PoE 2 map levels', 'What the filter hides at each endgame map level.'],
  'Валюта': ['PoE 2 currency prices', 'Path of Exile 2 currency prices and their highlight in the loot filter.'],
  'Экипировка': ['PoE 2 Orb of Chance bases', 'Pick equipment bases for Orb of Chance and highlight them in the filter.'],
  'Получить 100 лвл': ['PoE 2 level 100 guide', 'How to level a Path of Exile 2 character to 100, with a time calculator.'],
  'Кольцо Кулемака': ['Grip of Kulemak', 'Modifiers of the Grip of Kulemak ring in Path of Exile 2.'],
  'Алмаз суверена': ['Sovereign diamond jewel', 'Modifiers of the sovereign diamond jewel in Path of Exile 2.'],
  'Алмазные самоцветы': ['PoE 2 Diamond Jewels', 'Valuable Diamond Jewel modifiers in Path of Exile 2.'],
  'Лишние дырки': ['PoE 2 extra socket bases', 'Equipment with extra sockets in Path of Exile 2 and what it sells for.'],
};

function englishPages(pages: Map<string, Entry>): Map<string, Entry> {
  const named = new Map(Object.entries(englishSections).map(([name, texts]) => [viewPath(name), texts]));
  named.set(viewPath('Правила крафта', 'contracts'), ['Craft contract map', 'PoE 2 crafting simulator: currency requirements, item changes, refusal paths and gaps in coverage.']);
  const result = new Map<string, Entry>();

  for (const [route, page] of pages) {
    const item = uniques.items.find((entry) => viewPath('Уникальные', '', entry.name + ' ' + entry.base) === route);
    const base = bases.find((entry) => craftPath(slug(entry.base)) === route);
    const [heading, description] = named.get(route)
      ?? (item ? [item.name + ' — ' + item.base + ' in PoE 2', item.name + ' (' + item.base + '): modifiers and price in Path of Exile 2.'] : undefined)
      ?? ['Crafting ' + base?.base + ' in PoE 2', 'How to craft ' + base?.base + ' in Path of Exile 2: steps, costs and sale price.'];
    const links = new Map([...page.links].map(([key, label]) => [key, named.get(key)?.[0] ?? label.replace(/^Крафт /u, 'Crafting ').replace(/ в PoE 2$/u, '')]));
    result.set(route, { heading, description, lines: item?.mods ?? [], links });
  }

  return result;
}

function alternates(route: string): string {
  return [['ru', address(route)], ['en', address(route, 'en/')], ['x-default', address(route, 'en/')]]
    .map(([language, url]) => '<link rel="alternate" hreflang="' + language + '" href="' + url + '">')
    .join('\n    ');
}

function render(template: string, route: string, page: Entry, prefix: '' | 'en/'): string {
  const url = address(route, prefix);
  const title = escapeHtml(page.heading + ' | Let Me In');
  const description = escapeHtml(page.description);
  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': route === '/' ? 'WebSite' : 'WebPage',
    name: route === '/' ? 'Let Me In' : page.heading,
    url,
    description: page.description,
    inLanguage: prefix ? 'en' : 'ru',
  }).replaceAll('<', '\\u003c');
  const head = [
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + url + '">',
    alternates(route),
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:url" content="' + url + '">',
    '<script type="application/ld+json">' + schema + '</script>',
  ].join('\n    ');
  const links = [...page.links].filter(([key]) => key !== route)
    .map(([key, label]) => '<a href="' + address(key, prefix) + '">' + escapeHtml(label) + '</a>');
  const body = '<h1>' + escapeHtml(page.heading) + '</h1><p>' + description + '</p>'
    + page.lines.map(line => '<p>' + escapeHtml(line) + '</p>').join('')
    + '<nav>' + links.join(' · ') + '</nav>';

  const localized = prefix ? template.replace('<html lang="ru">', '<html lang="en">').replace('aria-label="Загрузка"', 'aria-label="Loading"').replace('Не загрузилось. Обнови страницу.', 'Failed to load. Refresh the page.') : template;

  return localized.replace(/<title>.*?<\/title>/u, () => head)
    .replace('<div id="app"></div>', () => '<div id="app">' + body + '</div>');
}

export async function writeSearchPages(dir: string, template: string): Promise<void> {
  const pages = catalog();
  const urls: string[] = [];

  for (const [prefix, list] of [['', pages], ['en/', englishPages(pages)]] as const) {
    for (const [route, page] of list) {
      const folder = path.join(dir, prefix, route.slice(1));
      const html = render(template, route, page, prefix);
      if (!html.includes('<h1>') || !html.includes('rel="canonical"'))
        throw new Error('Unexpected Pages template for ' + prefix + route);

      await fsPromises.mkdir(folder, { recursive: true });
      await fsPromises.writeFile(path.join(folder, 'index.html'), html);
      urls.push(address(route, prefix));
    }
  }

  const entries = urls.map(url => '<url><loc>' + escapeHtml(url) + '</loc></url>');

  await fsPromises.writeFile(path.join(dir, 'sitemap.txt'), urls.join('\n') + '\n');
  await fsPromises.writeFile(path.join(dir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n');
}
