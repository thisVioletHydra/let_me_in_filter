import type { CatalogItem } from './catalog.ts';

type Pair = { en?: string, ru?: string, hit?: boolean };

// Some items have no text on poe2db; the card still says what kind of thing it is.
const fallbacks: [(item: CatalogItem) => boolean, Pair][] = [
  [(item) => item.name === 'Albino Rhoa Feather', { en: 'A discarded avian feather with an unknown purpose.', ru: 'Брошенное птичье перо неизвестного назначения.' }],
  [(item) => item.name === 'Gold', { en: 'The currency of in-game vendors.', ru: 'Деньги для торговцев в игре.' }],
  [(item) => item.name.endsWith(' Relic'), { en: 'A relic for the Trial of the Sekhemas.', ru: 'Реликвия для Испытания Сехем.' }],
  [(item) => item.name === 'Djinn Barya', { en: 'Grants entry to the Trial of the Sekhemas.', ru: 'Пропуск в Испытание Сехем.' }],
  [(item) => item.group === 'Экипировка' || item.rules.some((rule) => rule.header.includes('chance preset')), { en: 'An equipment base.', ru: 'База экипировки.' }],
];

export function itemFacts(item: CatalogItem & { level?: number }): Pair[] {
  const facts: Pair[] = [{ en: item.en?.kind ?? (item.group === 'Экипировка' ? 'Equipment' : 'Item'), ru: item.info?.kind ?? item.label }];
  if (item.level)
    facts.push({ en: `Gem level ${item.level}`, ru: `Уровень камня ${item.level}` });

  if (item.info?.requires || item.en?.requires)
    facts.push({ en: item.en?.requires, ru: item.info?.requires });

  if (item.lines.length === 0 && item.enLines.length === 0) {
    const fallback = fallbacks.find(([matches]) => matches(item));
    if (fallback)
      facts.push(fallback[1]);
  }

  return facts;
}

// Lines pair up when both languages have the same count; otherwise each language keeps its own order.
export function itemLines(item: CatalogItem, hit: string): Pair[] {
  const count = Math.max(item.lines.length, item.enLines.length);

  return Array.from({ length: count }, (_, index) => ({
    en: item.enLines[index],
    ru: item.lines[index],
    hit: hit !== '' && item.lines[index] === hit,
  }));
}
