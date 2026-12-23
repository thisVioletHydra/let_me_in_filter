import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import descriptions from '../../data/item-descriptions.ru.json';

export function local(item: string, language: ClientLanguage) {
  return language === 'EN' ? item : descriptions[item as keyof typeof descriptions]?.ru ?? item;
}
