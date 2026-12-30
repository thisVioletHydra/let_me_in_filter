import { storedBase } from './tablet-top.ts';

import translations from '../../shared/data/tablet-uniques-ru.json' with { type: 'json' };
import uniques from '../../shared/data/uniques.json' with { type: 'json' };

// The same floor as for ordinary tablets: from 10 Chaos, by the prices the site was built with.
const floorChaos = 10;

const names: Record<string, string> = translations.names;

export const dearUniques = uniques.items
  .filter(item => item.base.endsWith(' Tablet') && item.price * storedBase.chaos >= floorChaos)
  .sort((a, b) => b.price - a.price)
  .map(item => ({ EN: item.name, RU: names[item.name] }));

// The stash search by unique names, so an ordinary tablet can never match.
export function uniqueTabletQuery(lang: 'RU' | 'EN'): string {
  return '"' + dearUniques.map(item => item[lang]).filter(Boolean).join('|') + '"';
}
