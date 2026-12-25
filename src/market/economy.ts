import type { Market, Quote } from './snapshot.ts';

import { marketPools, medianPrice, pooledTier, tierQuotes, tiers } from './tiers.ts';

export const units = ['Chaos', 'Exalted', 'Divine'] as const;
export type Unit = typeof units[number];

export type ExchangeRates = Record<Unit, number | undefined>;

export function displayPrice(divines: number | undefined, rates?: ExchangeRates): { amount: number, unit: Unit } | undefined {
  if (divines === undefined)
    return undefined;

  if (divines >= 1 || rates === undefined)
    return { amount: divines, unit: 'Divine' };

  const { Chaos: chaos, Exalted: exalted } = rates;
  if (chaos && divines >= chaos)
    return { amount: divines / chaos, unit: 'Chaos' };

  if (exalted)
    return { amount: divines / exalted, unit: 'Exalted' };

  return chaos ? { amount: divines / chaos, unit: 'Chaos' } : { amount: divines, unit: 'Divine' };
}

type ItemQuoteQuery = {
  quotes: Quote[],
  name: string,
  gemLevel: number | undefined,
};

// The catalog asks for hundreds of names per render, so each snapshot is indexed by name once.
const quoteIndexes = new WeakMap<Quote[], Map<string, Quote[]>>();

function quotesByName(quotes: Quote[]): Map<string, Quote[]> {
  const cached = quoteIndexes.get(quotes);
  if (cached)
    return cached;

  const index = new Map<string, Quote[]>();

  for (const quote of quotes) {
    const entries = index.get(quote.name);
    if (entries)
      entries.push(quote);
    else
      index.set(quote.name, [quote]);
  }

  quoteIndexes.set(quotes, index);

  return index;
}

export function findItemQuote({ quotes, name, gemLevel }: ItemQuoteQuery): Quote | undefined {
  let lowest: Quote | undefined;

  for (const quote of quotesByName(quotes).get(name) ?? []) {
    const lowerPrice = lowest === undefined || quote.divines < lowest.divines;
    if (quote.gemLevel === gemLevel && lowerPrice)
      lowest = quote;
  }

  return lowest;
}

export function makeEconomy(market: Market) {
  const quotes = tierQuotes(market.quotes);
  const byName = new Map(quotes.filter((quote) => quote.gemLevel === undefined).map((quote) => [quote.name, quote.divines]));
  const rates = {
    Chaos: byName.get('Chaos Orb'),
    Exalted: byName.get('Exalted Orb'),
    Divine: 1,
  };
  const preferred: Unit = market.referenceCurrency === 'exalted' && rates.Exalted !== undefined
    ? 'Exalted'
    : rates.Chaos === undefined ? (rates.Exalted === undefined ? 'Divine' : 'Exalted') : 'Chaos';
  const marketByPool = marketPools(quotes);
  const pools = new Map([...marketByPool].map(([pool, { quotes: entries, cutoffs }]) => {
    const bands = tiers.map(([tier], index) => {
      const prices = entries.filter((quote) => pooledTier(quote.divines, cutoffs) === tier)
        .map((quote) => quote.divines)
        .sort((first, second) => first - second);
      const mean = prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : undefined;

      return { tier, from: cutoffs[index], to: index === 0 ? undefined : cutoffs[index - 1], total: prices.length, low: prices[0], high: prices.at(-1), median: medianPrice(prices), mean };
    });

    return [pool, bands];
  }));
  const scales = new Map([...marketByPool].map(([pool, { scale }]) => [pool, scale]));

  return { mirror: byName.get('Mirror of Kalandra'), rates, preferred, pools, scales };
}
