import type { Quote } from './market.ts';

export const tiers = [
  ['SS', 1],
  ['S', 0.2],
  ['A', 0.15],
  ['B', 0.1],
  ['C', 0.05],
  ['D', 0.009],
  ['E', 0.005],
  ['F', 0],
] as const;

const staticOnly = new Set(['Gold', 'Scroll of Wisdom']);

export function tierFor(divines: number): typeof tiers[number][0] {
  return (tiers.find(([, minimum]) => divines >= minimum) ?? tiers[tiers.length - 1])[0];
}

export function tierQuotes(quotes: Quote[]): Quote[] {
  const unique = new Map<string, Quote>();
  for (const quote of quotes) {
    if (staticOnly.has(quote.name))
      continue;
    const key = JSON.stringify([quote.name, quote.gemLevel]);
    const previous = unique.get(key);
    if (!previous || quote.divines < previous.divines)
      unique.set(key, quote);
  }

  return [...unique.values()];
}

export type MarketTier = typeof tiers[number][0];

export const poolLabels: Record<string, string> = {
  Currency: 'Currency',
  Fragments: 'Фрагменты',
  Abyss: 'Бездна',
  UncutGems: 'Неогранённые камни',
  SkillGems: 'Камни умений',
  SpiritGems: 'Камни духа',
  SupportGems: 'Камни поддержки',
  LineageSupportGems: 'Камни наследия',
  Essences: 'Эссенции',
  SoulCores: 'Ядра душ',
  Idols: 'Идолы',
  Runes: 'Руны',
  Ritual: 'Ритуал и знамения',
  Expedition: 'Экспедиция',
  Delirium: 'Делириум',
  Breach: 'Разлом и катализаторы',
  Verisium: 'Верисий и сплавы',
  Forgemarks: 'Лиговая ковка',
};

const gemPools = new Map([
  ['Uncut Skill Gem', 'SkillGems'],
  ['Uncut Spirit Gem', 'SpiritGems'],
  ['Uncut Support Gem', 'SupportGems'],
]);

const multiples = [16, 8, 4, 2, 1, 0.5, 0.2, 0] as const;

export function medianPrice(sorted: number[]): number | undefined {
  if (!sorted.length)
    return undefined;

  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}

export function marketPools(quotes: Quote[]): Map<string, { quotes: Quote[], cutoffs: number[] }> {
  const groups = new Map<string, Quote[]>();
  for (const quote of tierQuotes(quotes)) {
    const category = quote.category === 'UncutGems'
      ? gemPools.get(quote.name) ?? quote.category
      : quote.category ?? 'Currency';
    const group = groups.get(category) ?? [];
    group.push(quote);
    groups.set(category, group);
  }

  return new Map([...groups].map(([pool, entries]) => {
    const median = medianPrice(entries.map(({ divines }) => divines).sort((a, b) => a - b)) ?? 0;
    const verisium = pool === 'Verisium' ? entries.find(({ name }) => name === 'Verisium') : undefined;
    const benchmark = verisium ? Math.min(median, 25 * verisium.divines) : median;
    const cutoffs = pool === 'Currency' || entries.length < 3
      ? tiers.map(([, minimum]) => minimum)
      : multiples.map((factor) => factor * benchmark);

    return [pool, { quotes: entries, cutoffs }];
  }));
}

export function pooledTier(divines: number, cutoffs: number[]): MarketTier {
  const index = cutoffs.findIndex((minimum) => divines >= minimum);

  return tiers[index]?.[0] ?? 'F';
}
