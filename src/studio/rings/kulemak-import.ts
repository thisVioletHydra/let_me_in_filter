import type { Mod } from './kulemak.ts';

import { mods } from './kulemak.ts';

import data from '../../data/kulemak-stats.json' with { type: 'json' };

// English and Russian explicit stats from /api/trade2/data/stats, keyed by trade stat ID.
const groups = new Map(Object.entries(data.groups).map(([id, keys]) => [Number(id), keys] as const));
const patterns = new Map<string, string>();

function normalize(line: string) {
  return line.toLowerCase().replaceAll('ё', 'е').replace(/[\d#]+/gu, '#').replace(/[^a-zа-я#]/gu, '');
}

for (const [key, stat] of Object.entries(data.stats)) {
  patterns.set(normalize(stat.en), key);
  patterns.set(normalize(stat.ru), key);
}

export function parseKulemak(text: string) {
  const lines = text.replace(/\r/gu, '').split('\n').map(line => line.trim());
  const title = lines.findIndex(line => /^(Grip of Kulemak|Хватка Кулемака)$/iu.test(line));
  const found: Mod[] = [];
  const unmatched: string[] = [];
  const rolls = new Map<number, string[]>();
  const hits = new Map<string, string[]>();
  const error = (message: string) => ({ found, unmatched, rolls, message });

  if (title < 0)
    return error('Нужно кольцо Grip of Kulemak / Хватка Кулемака.');

  const body = lines.slice(title + 1).map(line => line
    .replace(/\([+−–\d.,%\s-]+\)/gu, '')
    .replace(/\((?:implicit|enchant|rune|crafted|fractured|desecrated|augmented|скрытый|осквернённый)\)/giu, '')
    .trim());

  for (let index = 0; index < body.length; index++) {
    const line = body[index];
    if (!line || /^(?:-{3,}|\{|\(|Abyssal Signet|Печатка Бездны|Кольцо Бездны|Requires|Requirements|Level:|Item Level:|Уровень|Требуется|Требования|Quality|Качество|Corrupted|Осквернен|Осквернён|Mirrored|Отражено|Note:|Заметка:|Inflict Abyssal Wasting on Hit|Накладывает истощение Бездны|Drink deeply|Let the Abyss|Испей сполна|Пусть вь[ёе]тся)/iu.test(line))
      continue;

    if (/reduced (?:Light Radius|Presence Area of Effect)|(?:радиуса обзора|области действия присутствия)/iu.test(line))
      continue;

    let match = '';

    for (let length = 1; length <= Math.min(3, body.length - index); length++) {
      const part = body.slice(index, index + length).join(' ');
      const key = patterns.get(normalize(part));
      if (key) {
        const entries = hits.get(key) ?? [];
        entries.push(part);
        hits.set(key, entries);
        match = key;
        index += length - 1;
        break;
      }
    }

    if (match === '')
      unmatched.push(line);
  }

  // Consume both halves before matching standalone attack speed (also part of Onslaught).
  const ordered = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);

  for (const [id, keys] of ordered) {
    const mod = mods.find(item => item.id === id);
    if (!mod || !keys.every(key => hits.get(key)?.length))
      continue;

    found.push(mod);
    rolls.set(id, keys.map(key => hits.get(key)?.shift() ?? ''));
  }

  for (const entries of hits.values())
    unmatched.push(...entries);

  if (found.length > 4)
    return error('Распознано больше четырёх свойств. Проверь, что вставлено одно кольцо.');

  if (found.length === 0)
    return error('Не нашёл особых свойств. Скопируй кольцо целиком, включая строки модов.');

  return error('');
}

export function tradeLink(items: Mod[], league: string) {
  const filters = [...new Set(items.flatMap(item => groups.get(item.id) ?? []))].map(id => ({ id, disabled: false }));
  const query = {
    query: { status: { option: 'securable' }, name: 'Grip of Kulemak', stats: [{ type: 'and', filters }] },
    sort: { price: 'asc' },
  };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify(query));
}

export function askingPrice(samples: string) {
  const prices = samples.split(/[;\s]+/u).map(value => Number(value.replace(',', '.')))
    .filter(value => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b);
  const mid = Math.floor(prices.length / 2);

  if (prices.length < 3)
    return undefined;

  return (prices[mid] + prices[prices.length - mid - 1]) / 2;
}
