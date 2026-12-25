import { items } from '../../data/uniques.json';

import mentioned from '../../data/mentioned-uniques.json';

// Uniques that guide texts name (data/mentioned-uniques.json): they become chips too and open on the uniques page.
// The build keeps only those in this import, see studio-build.ts.
export const uniqueChips = new Map(items.filter((item) => mentioned.includes(item.name)).map((item) => {
  const payload = item.icon.split('/image/')[1]?.split('/')[0] ?? '';
  const file = (JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/'))) as [number, number, { f: string }])[2].f;

  return [item.name, {
    icon: `${import.meta.env.BASE_URL}unique-icons/${file.replaceAll('/', '_')}.webp`,
    hash: new URLSearchParams({ group: 'unikalnye', item: `${item.name} ${item.base}` }).toString(),
  }];
}));
