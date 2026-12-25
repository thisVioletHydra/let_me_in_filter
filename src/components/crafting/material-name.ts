import type { ClientLanguage } from '../../studio/crafting/trade.ts';

import { russianTexts } from '../../studio/catalog/studio-item-info.ts';

export function local(item: string, language: ClientLanguage) {
  return language === 'EN' ? item : russianTexts()[item]?.ru ?? item;
}
