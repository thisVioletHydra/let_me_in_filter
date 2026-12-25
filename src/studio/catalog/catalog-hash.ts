import { slug } from './slug.ts';

// Рецепты живут по коротким адресам #craft/<база>/<стратегия>.
export const craftGroup = 'Магические базы';

export function readCraftHash(): { base: string, way: string } | undefined {
  const [root, base = '', way = ''] = window.location.hash.slice(1).split('/');

  return root === 'craft' ? { base, way } : undefined;
}

export function craftHash(base = '', way = ''): string {
  return '#' + ['craft', base, way].filter(Boolean).join('/');
}

export function readHashView(): { group?: string, category?: string } {
  if (readCraftHash())
    return { group: craftGroup };

  const params = new URLSearchParams(window.location.hash.slice(1));

  return { group: params.get('group') ?? undefined, category: params.get('category') ?? undefined };
}

// A link that opens the catalog with this item's card.
export function itemLink(name: string, group = 'Все предметы'): string {
  const params = new URLSearchParams({ group: slug(group), item: name });

  return `${window.location.origin}${window.location.pathname}#${params.toString()}`;
}

export function viewHash(nextGroup: string, nextCategory: string): string {
  if (nextGroup === craftGroup)
    return craftHash();

  const params = new URLSearchParams();

  if (nextGroup !== 'Все предметы')
    params.set('group', slug(nextGroup));

  if (nextCategory)
    params.set('category', slug(nextCategory));

  const text = params.toString();

  return text ? `#${text}` : window.location.pathname + window.location.search;
}
