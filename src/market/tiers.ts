import type { Quote } from './snapshot.ts';

import { currencyLabels, currencyPool } from './currency.ts';

// Top cutoffs step ×5 around a Divine Orb (1 div), split at geometric midpoints: S ≈ 1/√5…√5, SS ≈ √5…5√5.
export const tiers = [
  ['SSS', 11],
  ['SS', 2.2],
  ['S', 0.45],
  ['A', 0.2],
  ['B', 0.1],
  ['C', 0.05],
  ['D', 0.009],
  ['E', 0.005],
  ['F', 0],
] as const;

const staticOnly = new Set(['Gold', 'Scroll of Wisdom']);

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
  ...currencyLabels,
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

export const multiples = [32, 16, 8, 4, 2, 1, 0.5, 0.2, 0] as const;

// How a pool's cutoffs were derived, so Studio can show the arithmetic behind each tier.
export type PoolScale =
  | { kind: 'currency' }
  | { kind: 'small', size: number }
  | { kind: 'median', size: number, median: number, benchmark: number, lower: number };

// S, SS and SSS mean the same money in every pool: a pool's median only spreads the tiers below S.
const topTiers = 3;
const lowestTop = tiers[topTiers - 1][1];
const topFactor = multiples[topTiers - 1];

export function medianPrice(sorted: number[]): number | undefined {
  if (sorted.length === 0)
    return undefined;

  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}

export function marketPools(quotes: Quote[]): Map<string, { quotes: Quote[], cutoffs: number[], scale: PoolScale }> {
  const groups = new Map<string, Quote[]>();

  for (const quote of tierQuotes(quotes)) {
    const category = quote.category === 'UncutGems'
      ? gemPools.get(quote.name) ?? quote.category
      : quote.category === 'Currency' ? currencyPool(quote.name) : quote.category ?? 'Currency';
    const group = groups.get(category) ?? [];
    group.push(quote);
    groups.set(category, group);
  }

  return new Map([...groups].map(([pool, entries]) => {
    const median = medianPrice(entries.map(({ divines }) => divines).sort((a, b) => a - b)) ?? 0;
    const verisium = pool === 'Verisium' ? entries.find(({ name }) => name === 'Verisium') : undefined;
    const benchmark = verisium ? Math.min(median, 25 * verisium.divines) : median;
    const scale: PoolScale = Object.hasOwn(currencyLabels, pool)
      ? { kind: 'currency' }
      : entries.length < 3
        ? { kind: 'small', size: entries.length }
        : { kind: 'median', size: entries.length, median, benchmark, lower: Math.min(benchmark, lowestTop / topFactor) };
    const cutoffs = scale.kind === 'median'
      ? multiples.map((factor, index) => index < topTiers ? tiers[index][1] : factor * scale.lower)
      : tiers.map(([, minimum]) => minimum);

    return [pool, { quotes: entries, cutoffs, scale }];
  }));
}

export function pooledTier(divines: number, cutoffs: number[]): MarketTier {
  const index = cutoffs.findIndex((minimum) => divines >= minimum);

  return tiers[index]?.[0] ?? 'F';
}
