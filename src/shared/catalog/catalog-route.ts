import { siteBase } from '#i18n/locale.ts';
import { slug } from './slug.ts';

// Адреса разделов без # и =: /<раздел>/<подраздел>, /<раздел>/item/<предмет>, /craft/<база>/<стратегия>.
export const craftGroup = 'Базы под крафт';

const allGroup = slug('Все предметы');

// Retired guides redirect to the surviving route; these numbers are stable links, not list indices.
export const retiredFarmRoutes: Record<string, string> = {
  'vaal/5': 'vaal/1',
  'delirium/3': 'delirium/2',
  'expedition/3': 'expedition/1',
  'abyss/3': 'abyss/2',
  'abyss/4': 'abyss/2',
  'ritual/2': 'ritual/1',
  'ritual/5': 'ritual/4',
  'breach/2': 'breach/1',
  'circle': 'corruption/1',
  'circle/1': 'corruption/1',
  'wisp': '',
  'wisp/1': '',
  'rogue': '',
  'rogue/1': '',
};

// Путь внутри сайта. Названия пишутся латиницей, «Все предметы» живут в корне.
export function viewPath(group: string, category = '', item = ''): string {
  const section = slug(group) === allGroup ? '' : slug(group);
  if (section === slug(craftGroup) && !item)
    return craftPath();

  // Маршрут фарма состоит из двух частей (delirium/3), косая черта в нём остаётся.
  if (section === slug('Стратегии фарма')) category = retiredFarmRoutes[category] ?? category;

  const parts = item ? [section, 'item', slug(item)] : [section, ...category.split('/').map(slug)];

  return '/' + parts.filter(Boolean).join('/');
}

export function craftPath(base = '', way = ''): string {
  return ['/craft', base, way].filter(Boolean).join('/');
}

// Адрес с подпапкой сайта, годится для href и новой вкладки.
export function viewHref(path: string): string {
  return siteBase + path.slice(1);
}

export function viewUrl(path: string): string {
  return window.location.origin + viewHref(path);
}

// A link that opens the catalog with this item's card.
export function itemLink(name: string, group = 'Все предметы'): string {
  return viewUrl(viewPath(group, '', name));
}

// Уже разосланные ссылки вида #group=…&category=…&item=… и #craft/… ведут на новые адреса.
export function pathFromHash(hash: string): string | undefined {
  const text = hash.slice(1);
  const [root, base, way] = text.split('/');
  if (root === 'craft')
    return craftPath(base, way);

  const params = new URLSearchParams(text);
  const group = params.get('group');
  // В старых ссылках на маршрут фарма вместо косой черты стоит дефис: delirium-3.
  const category = params.get('category')?.replace(/^([a-z]+)-(\d+)$/u, '$1/$2');
  const item = params.get('item');
  if (group === null && category === undefined && item === null)
    return undefined;

  return viewPath(group ?? 'Все предметы', category ?? '', item ?? '');
}
