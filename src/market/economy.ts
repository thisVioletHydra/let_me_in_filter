import type { Market, Quote } from './snapshot.ts';

import { marketPools, medianPrice, pooledTier, tierQuotes, tiers } from './tiers.ts';

export const units = ['Chaos', 'Exalted', 'Divine'] as const;
export type Unit = typeof units[number];

type ItemQuoteQuery = {
  quotes: Quote[],
  name: string,
  gemLevel: number | undefined,
};

export function findItemQuote({ quotes, name, gemLevel }: ItemQuoteQuery): Quote | undefined {
  let lowest: Quote | undefined;

  for (const quote of quotes) {
    const lowerPrice = lowest === undefined || quote.divines < lowest.divines;
    if (quote.name === name && quote.gemLevel === gemLevel && lowerPrice)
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
  const pools = new Map([...marketPools(quotes)].map(([pool, { quotes: entries, cutoffs }]) => {
    const bands = tiers.map(([tier]) => {
      const prices = entries.filter((quote) => pooledTier(quote.divines, cutoffs) === tier)
        .map((quote) => quote.divines)
        .sort((first, second) => first - second);

      return { tier, total: prices.length, low: prices[0], high: prices.at(-1), median: medianPrice(prices) };
    });

    return [pool, bands];
  }));

  return { mirror: byName.get('Mirror of Kalandra'), rates, preferred, pools };
}
