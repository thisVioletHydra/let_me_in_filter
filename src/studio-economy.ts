import type { Market } from '#filter/market';

import { marketPools, medianPrice, pooledTier, tierQuotes, tiers } from '#filter/market-tiers';

export const units = ['Chaos', 'Exalted', 'Divine'] as const;
export type Unit = typeof units[number];

const currencyNames: Record<Unit, string> = {
  Chaos: 'Chaos Orb',
  Exalted: 'Exalted Orb',
  Divine: 'Divine Orb',
};
const decimal = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 4 });

export function formatPrice(amount: number | undefined): string {
  return amount === undefined ? '—' : decimal.format(amount);
}

export function makeEconomy(market: Market) {
  const quotes = tierQuotes(market.quotes);
  const byName = new Map(quotes.filter((quote) => quote.gemLevel === undefined).map((quote) => [quote.name, quote.divines]));
  const rates = {
    Chaos: byName.get(currencyNames.Chaos),
    Exalted: byName.get(currencyNames.Exalted),
    Divine: 1,
  };
  const preferred = market.referenceCurrency === 'exalted' && rates.Exalted !== undefined
    ? 'Exalted'
    : rates.Chaos !== undefined ? 'Chaos' : rates.Exalted !== undefined ? 'Exalted' : 'Divine';
  const pools = new Map([...marketPools(quotes)].map(([pool, { quotes: entries, cutoffs }]) => {
    const bands = tiers.map(([tier]) => {
      const prices = entries.filter((quote) => pooledTier(quote.divines, cutoffs) === tier)
        .map((quote) => quote.divines)
        .sort((first, second) => first - second);

      return { tier, total: prices.length, low: prices[0], high: prices.at(-1), median: medianPrice(prices) };
    });

    return [pool, bands];
  }));

  return { mirror: byName.get('Mirror of Kalandra'), rates, preferred, pools, bands: pools.get('Currency') ?? [] };
}
