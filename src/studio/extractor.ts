import type { Rule } from '#filter/core/studio';

import russian from '../data/base-names.ru.json';

const aliases = new Map([
  ['сфера хаоса', 'Chaos Orb'],
  ['орб хаоса', 'Chaos Orb'],
  ['хаос', 'Chaos Orb'],
  ['божественная сфера', 'Divine Orb'],
  ['сфера возвышения', 'Exalted Orb'],
  ['сфера алхимии', 'Orb of Alchemy'],
  ['сфера отмены', 'Orb of Annulment'],
  ['зеркало каландры', 'Mirror of Kalandra'],
  ['свиток мудрости', 'Scroll of Wisdom'],
  ['сфера царей', 'Regal Orb'],
  ['сфера усиления', 'Orb of Augmentation'],
]);

function itemAlias(name: string) {
  return aliases.get(name.trim().toLowerCase()) ?? name.trim();
}

const russianBases = new Map(Object.entries(russian.bases));
const classes = new Map([
  ...Object.entries(russian.classes),
  ['таблички', 'Tablet'],
  ['валюта', 'Stackable Currency'],
  ['накапливаемая валюта', 'Stackable Currency'],
  ['currency', 'Stackable Currency'],
  ['кольца', 'Rings'],
  ['амулеты', 'Amulets'],
  ['перчатки', 'Gloves'],
  ['шлемы', 'Helmets'],
  ['сапоги', 'Boots'],
  ['обувь', 'Boots'],
  ['доспехи', 'Body Armours'],
  ['пояса', 'Belts'],
  ['путевые камни', 'Waystones'],
]);
const rarities = new Map([
  ['обычный', 'Normal'],
  ['волшебный', 'Magic'],
  ['волшебная', 'Magic'],
  ['волшебное', 'Magic'],
  ['магический', 'Magic'],
  ['редкий', 'Rare'],
  ['уникальный', 'Unique'],
  ['обычная', 'Normal'],
  ['магическая', 'Magic'],
  ['редкая', 'Rare'],
  ['уникальная', 'Unique'],
  ['обычное', 'Normal'],
  ['магическое', 'Magic'],
  ['редкое', 'Rare'],
  ['уникальное', 'Unique'],
]);

// The longest base name inside a magic or superior item's name, between word boundaries.
function containedBase(name: string, bases: Iterable<string>) {
  const padded = ' ' + name + ' ';
  let found: string | undefined;

  for (const entry of bases) {
    if (padded.includes(' ' + entry.toLowerCase() + ' ') && entry.length > (found?.length ?? 0))
      found = entry;
  }

  return found;
}

export type ItemLine = { text: string, tier: string | undefined };

// Properties, level and modifiers as the player reads them: no separators, requirements or roll ranges.
function describeItem(lines: string[]): ItemLine[] {
  const result: ItemLine[] = [];
  let tier: string | undefined;

  for (const line of lines) {
    if (line.startsWith('{')) {
      tier = /\((?:Tier|Уровень|Тир|Ранг): (\d+)\)/iu.exec(line)?.[1];
      continue;
    }

    if (/^-{4,}$/u.test(line))
      tier = undefined;
    else if (line && !/^(?:Requires|Требуется|Требования|Item Level|Уровень предмета)/iu.test(line))
      result.push({ text: line.replace(/(\d)\([\d.+-]+\)/gu, '$1'), tier });
  }

  return result.slice(0, 20);
}

export function extractItem(text: string, bases: string[]) {
  const lines = text.replace(/\r/gu, '').split('\n').map((line) => line.trim());
  const index = lines.findIndex((line) => /^(?:Rarity|Редкость):/iu.test(line));
  const end = lines.findIndex((line) => /^-{4,}$/u.test(line));
  if (index < 0 || end <= index + 1)
    return undefined;

  const header = lines.slice(index + 1, end).filter(Boolean);
  const raw = header.at(-1)?.replace(/^<<[^>]+>>\s*/u, '');
  if (!raw || raw.includes(':'))
    return undefined;

  const field = (pattern: RegExp) => lines.find((line) => pattern.test(line))?.split(':').slice(1).join(':').trim() ?? '';
  const numeric = (pattern: RegExp) => Number(field(pattern).match(/\d+/u)?.[0] ?? 0);
  const kind = field(/^(?:Item Class|Класс предмета|Класс):/iu);
  const rarity = field(/^(?:Rarity|Редкость):/iu);
  const normalized = rarities.get(rarity.toLowerCase()) ?? rarity;
  const name = itemAlias(raw);
  const lower = name.toLowerCase();
  const affixed = normalized === 'Magic' || normalized === 'Normal';
  // The filter is written in English, so a Russian client's base name is translated first.
  const localBase = russianBases.has(lower) ? lower : affixed ? containedBase(lower, russianBases.keys()) : undefined;
  const base = russianBases.get(localBase ?? '')
    ?? bases.find((entry) => entry.toLowerCase() === lower)
    ?? (affixed ? containedBase(lower, bases) : undefined)
    ?? name;
  const unidentified = lines.map((line) => /^(?:Unidentified|Неопознан[а-яё]*)(?: \((?:Tier )?(\d+)(?: уровень)?\))?$/iu.exec(line)).find(Boolean);
  const tier = numeric(/^(?:Item Tier|Tier|Тир предмета|Ранг предмета):/iu) || Number(unidentified?.[1] ?? 0);
  const itemLevel = numeric(/^(?:Item Level|Уровень предмета):/iu);

  return {
    text,
    base,
    // The base as the client wrote it, for searching the trade site in the same language.
    localBase: localBase ? name.slice(lower.indexOf(localBase), lower.indexOf(localBase) + localBase.length) : base,
    name: header.length > 1 ? header[0] + ' · ' + raw : raw,
    lines: describeItem(lines.slice(end + 1)),
    title: header.length > 1 ? header[0] : '',
    sample: {
      itemClass: classes.get(kind.toLowerCase()) ?? (kind || classes.get(rarity.toLowerCase()) || ''),
      rarity: ['Magic', 'Rare', 'Unique'].includes(normalized) ? normalized : 'Normal',
      itemLevel,
      quality: numeric(/^(?:Quality|Качество)(?: \([^)]+\))?:/iu),
      sockets: field(/^(?:Sockets|Гнёзда|Гнезда):/iu).match(/[a-z]/giu)?.length ?? 0,
      stack: numeric(/^(?:Stack Size|Размер стопки|Размер пачки|Размер стопы):/iu) || 1,
      gemLevel: numeric(/^(?:Gem Level|Уровень камня):/iu) || (/gem|камень/iu.test(base) ? numeric(/^(?:Level|Уровень):/iu) : 0),
      waystoneTier: numeric(/^(?:Waystone Tier|Map Tier|Уровень путевого камня):/iu) || Number(/\(Tier (\d+)\)/iu.exec(base)?.[1] ?? 0),
      unidentifiedItemTier: tier,
      corrupted: lines.some((line) => /^(?:Corrupted|Осквернен[а-яё]*|Осквернён[а-яё]*|Осквернено)$/iu.test(line)),
      magicName: normalized === 'Magic' ? raw : undefined,
      identified: !unidentified,
    },
  };
}

function resolveLayout(name: string, rules: Rule[]): string {
  if (!/[а-яё]/u.test(name))
    return name;

  const literal = rules.some((rule) => [rule.header, ...rule.lines].join(' ').toLowerCase().includes(name));
  if (literal)
    return name;

  const russian = 'йцукенгшщзфывапролдячсмить';
  const english = 'qwertyuiopasdfghjklzxcvbnm';

  return name.replace(/[а-яё]/gu, (letter) => english[russian.indexOf(letter)] ?? letter);
}

export function parseLookup(query: string, rules: Rule[] = []): { name: string, tier: string | undefined } {
  const input = query.trim();
  const suffix = /\s+(?:тир|tier|t)\s*(ss|[sabcdef]|\d+)$/iu.exec(input);
  const name = itemAlias(suffix ? input.slice(0, suffix.index) : input);

  return { name: resolveLayout(name.toLowerCase(), rules), tier: suffix?.[1].toUpperCase() };
}
