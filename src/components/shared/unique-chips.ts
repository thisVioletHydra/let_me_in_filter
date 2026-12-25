import { items } from '../../data/uniques.json';
import { iconPayload, localArt } from '../../studio/catalog/unique-art.ts';
import { viewPath } from '../../studio/catalog/catalog-route.ts';

import mentioned from '../../data/mentioned-uniques.json';

// Uniques that guide texts name (data/mentioned-uniques.json): they become chips too and open on the uniques page.
// The build keeps only those in this import, see studio-build.ts.
export const uniqueChips = new Map(items.filter((item) => mentioned.includes(item.name)).map((item) => {
  const { f: art } = iconPayload(item.icon);

  return [item.name, {
    icon: art === undefined ? item.icon : localArt(art),
    path: viewPath('Уникальные', '', `${item.name} ${item.base}`),
  }];
}));
