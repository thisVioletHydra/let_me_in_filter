import type { ClientLanguage } from '#features/craft-bases/trade.ts';

import data from './data/waystone-mods.json' with { type: 'json' };

// Поиск в тайнике игры вмещает 250 символов.
export const searchLimit = 250;

// Одна строка с отрицанием: подсвечиваются только камни без отмеченных свойств.
export function waystoneRegex(ids: ReadonlySet<string>, language: ClientLanguage): string {
  const terms = data.mods.filter(mod => ids.has(mod.id)).map(mod => mod.search[language]);

  return terms.length ? `"!${terms.join('|')}"` : '';
}
