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
