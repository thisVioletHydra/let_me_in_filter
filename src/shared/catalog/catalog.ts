import type { Rule } from '#filter/core/studio.ts';
import type { ItemDescription } from '#build/studio-descriptions.ts';
import type { Market } from '#market/snapshot.ts';

import { findItemQuote } from '#market/economy.ts';
import { command, groupOf, rulePool, tags } from '#filter/core/studio.ts';
import { currencyPool } from '#market/currency.ts';
import { poolLabels } from '#market/tiers.ts';
import { mechanicHome } from './mechanic-home.ts';
import { librarySections } from './library-sections.ts';
import { describedItems, itemInfo, itemInfoEn } from './studio-item-info.ts';

export const tiers = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'];
const sections = new Map(librarySections(Object.keys(poolLabels))
  .flatMap(({ pools, label }) => pools.map((pool) => [pool, label] as const)));

const chancePresetHeader = 'Hide # Loot Studio chance preset';

const kinds: Record<string, string> = {
  Династический: 'LineageSupportGems',
  Руна: 'Runes',
  'Ядро душ': 'SoulCores',
  Идол: 'Idols',
  Предзнаменования: 'Ritual',
  'Глаз Бездны': 'Abyss',
  'Обрывки карт': 'Fragments',
  Валюта: 'Currency',
};

// Reference cards without a filter rule still belong to a section, not to «Прочее».
const homes: Record<string, string> = {
  'Таблички предтеч': 'Карты и ключи',
  'Путевые камни': 'Карты и ключи',
  'Начертанные Ультиматумы': 'Карты и ключи',
  'Дары чрева': 'Механики и награды',
};

// Items the filter styles without a market quote still have an obvious home.
function currencyHome(name: string) {
  if (name === 'Gold' || name.endsWith(' Feather'))
    return { group: 'Прочее', category: 'Прочее' };

  let pool = currencyPool(name);
  if (name.startsWith('Omen of '))
    pool = 'Ritual';
  else if (name.includes('Essence of '))
    pool = 'Essences';

  return { group: sections.get(pool) ?? 'Прочее', category: poolLabels[pool] ?? pool };
}

function category(name: string, rules: Rule[], info?: ItemDescription) {
  const mechanic = mechanicHome(name);
  if (mechanic)
    return { group: 'Механики и награды', category: mechanic === 'Wombgifts' ? 'Дары чрева' : poolLabels[mechanic] ?? mechanic };

  const kind = info?.kind?.split(',')[0] ?? '';
  const home = rules.length ? undefined : homes[kind];
  if (home)
    return { group: home, category: kind };

  const pool = rules.map(rulePool).find(Boolean) ?? kinds[kind];
  if (pool)
    return { group: sections.get(pool) ?? 'Прочее', category: poolLabels[pool] ?? pool };

  const group = rules.length ? groupOf(rules[0]) : 'Прочее';

  if (group === 'Currency & Crafting')
    return currencyHome(name);

  // Relics and the Djinn Barya have no kind of their own: do not repeat the section name under itself.
  const rest = group === 'Карты и ключи' ? 'Реликвии и Барья' : group;

  return { group, category: kind || rest };
}

export function catalogItems(rules: Rule[]) {
  const byName = new Map<string, Rule[]>();

  for (const rule of rules) {
    for (const name of tags(rule, 'BaseType')) {
      const entries = byName.get(name) ?? [];
      entries.push(rule);
      byName.set(name, entries);
    }
  }

  // A rule without «==» may hold a piece of a name («Essence of») as a catch-all: that is not an item.
  for (const [name, entries] of byName) {
    const partial = entries.every((rule) => !command(rule, 'BaseType').startsWith('=='));
    if (partial && [...byName.keys()].some((other) => other !== name && other.includes(name)))
      byName.delete(name);
  }

  for (const name of describedItems()) {
    if (!byName.has(name))
      byName.set(name, []);
  }

  return Array.from(byName, ([name, entries]) => {
    const info = itemInfo(name);
    // The chance preset hides plain bases so the Orb of Chance can pick them; it is not a category of its own.
    const { group, category: label } = category(name, entries.filter((rule) => rule.header !== chancePresetHeader), info);
    const lines = [...info?.stats ?? [], info?.hint ?? ''].filter((line) => line && !line.startsWith('Категория:'));
    const en = itemInfoEn(name);
    const enLines = [...en?.stats ?? [], en?.hint ?? ''].filter((line) => line && !line.startsWith('Category:'));
    const title = [name, info?.ru].join(' ').toLowerCase();
    const text = [title, group, label, info?.kind, ...lines, en?.kind, ...enLines].join(' ').toLowerCase();

    return { name, rules: entries, info, en, group, label, lines, enLines, title, text };
  });
}

export type CatalogItem = ReturnType<typeof catalogItems>[number];

export const mechanics = ['Снаряды', 'Цепь', 'Огонь', 'Холод', 'Молния', 'Хаос', 'Крит', 'Броня', 'Мана', 'Скорость'];

const synonyms: Record<string, string> = {
  цепь: 'цеп',
  снаряды: 'снаряд',
  крит: 'критич',
  огонь: 'огн',
  молния: 'молни',
  броня: 'брон',
  умножения: 'больше',
  умножение: 'больше',
};

export function searchTerms(query: string): string[] {
  return query.toLowerCase().split(/[\s,]+/u).filter(Boolean).map((word) => {
    if (/^(джем|гем|камень|камня)$/u.test(word))
      return 'камни';

    if (/^(отскок|рикошет|цепочк|цепи)/u.test(word))
      return 'цеп';

    return Object.hasOwn(synonyms, word) ? synonyms[word] : word;
  });
}

export function matchingLine(lines: string[], terms: string[]): string {
  let best = '';
  let score = 0;

  for (const line of lines) {
    const lower = line.toLowerCase();
    const matches = terms.filter((term) => lower.includes(term)).length;
    if (matches > score) {
      best = line;
      score = matches;
    }
  }

  return best;
}

export function catalogPrice(item: CatalogItem, market?: Market, rule = item.rules[0]): number | undefined {
  if (market === undefined)
    return undefined;

  return findItemQuote({
    quotes: market.quotes,
    name: item.name,
    gemLevel: gemLevel(rule),
  })?.divines;
}

// The gem level a rule asks for, such as 20 in «GemLevel == 20».
export function gemLevel(rule?: Rule): number | undefined {
  const level = rule && /^==\s+(\d+)$/u.exec(command(rule, 'GemLevel'))?.[1];

  return level === undefined ? undefined : Number(level);
}

// Higher market tiers first; items without a tier go last.
export function tierRank(tier?: string): number {
  const index = tiers.indexOf(tier ?? '');

  return index === -1 ? tiers.length : index;
}

export function comparePrices(first: number | undefined, second: number | undefined, descending: boolean): number {
  if (first === undefined)
    return second === undefined ? 0 : 1;

  if (second === undefined)
    return -1;

  return descending ? second - first : first - second;
}

export function catalogGroups(items: CatalogItem[]): Map<string, { count: number, labels: Set<string>, icon: string }> {
  const map = new Map<string, { count: number, labels: Set<string>, icon: string }>();

  for (const item of items) {
    const entry = map.get(item.group) ?? { count: 0, labels: new Set<string>(), icon: item.name };
    entry.count++;
    entry.labels.add(item.label);
    map.set(item.group, entry);
  }

  return map;
}
