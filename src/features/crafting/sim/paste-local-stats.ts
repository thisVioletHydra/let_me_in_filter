import type { Base, CraftData } from './data.ts';

type Pair = { text: string, ru?: string };
const slot = /\(-?\d+(?:\.\d+)?[–—-]-?\d+(?:\.\d+)?\)|\d+(?:[.,]\d+)?/gu;
const key = (text: string) => text.toLowerCase().replace(/ё/gu, 'е').replace(/\s+/gu, ' ').trim();
const cache = new WeakMap<CraftData, Map<string, string | null>>();

// A spelling is safe only when every matching row yields the same English template.
function register(table: Map<string, string | null>, pair: Pair) {
  const english = pair.text.split('\n');
  const russian = pair.ru?.split('\n') ?? [];
  if (english.length !== russian.length)
    return;

  russian.forEach((line, index) => {
    const en = english[index]!;
    // Don't transfer positions across translations which reorder distinct values.
    const numbers = (value: string) => value.match(slot)?.join('|').replace(/[—–]/gu, '-').replace(/,/gu, '.') ?? '';
    if (numbers(line) !== numbers(en))
      return;

    const from = key(line.replace(slot, '#'));
    const to = en.replace(slot, '#');
    table.set(from, table.has(from) && table.get(from) !== to ? null : to);
  });
}

function translations(data: CraftData) {
  const cached = cache.get(data);
  if (cached)
    return cached;

  const table = new Map<string, string | null>();

  for (const pair of [...data.mods, ...data.grown, ...data.bloodmarks, ...data.essences.flatMap(it => it.effects), ...data.augments.flatMap(it => it.effects)])
    register(table, pair);

  cache.set(data, table);

  return table;
}

export function localStats(data: CraftData, base: Base | undefined) {
  const table = translations(data);
  const implicit = new Map<string, string | null>();
  base?.implicits.forEach((text, item) => register(implicit, { text, ru: base.implicitsRu[item] }));

  return (line: string) => {
    // A printed roll can have an additional parenthesized tier range in advanced copies.
    const values: string[] = [];
    const form = key(line.replace(/\d+(?:[.,]\d+)?(?:\(-?\d+(?:[.,]\d+)?[-—–]-?\d+(?:[.,]\d+)?\))?/gu, (value) => {
      values.push(value.replace(/,/gu, '.').replace(/[—–]/gu, '-'));

      return '#';
    }));
    const template = implicit.has(form) ? implicit.get(form) : table.get(form);
    let i = 0;

    return template?.replace(/#/gu, () => values[i++]!) ?? line;
  };
}
