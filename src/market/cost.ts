// Money spent on something: what was used, priced by the market snapshot. Whoever uses things
// only counts them by name; prices live here.
import type { Market } from './snapshot.ts';

export type Spent = Record<string, number>;
export type CostRow = { name: string, count: number, cost: number | undefined };

export const amount = (value: number): string => value.toLocaleString('ru', { maximumFractionDigits: value < 1 ? 3 : 1 });

export const priceOf = (market: Market | undefined, name: string): number | undefined => market?.quotes.find(quote => quote.name === name)?.divines;

export function costRows(market: Market | undefined, spent: Spent): CostRow[] {
  return Object.entries(spent).map(([name, count]) => {
    const price = priceOf(market, name);

    return { name, count, cost: price === undefined ? undefined : price * count };
  });
}

// Something without a market price adds nothing to a sum.
export const costSum = (rows: CostRow[]): number => rows.reduce((sum, row) => sum + (row.cost ?? 0), 0);

export const runningTotal = (market: Market | undefined, before: number | undefined, name: string): number => (before ?? 0) + (priceOf(market, name) ?? 0);

// Every attempt: what the thrown away ones took, this one, and a base for each.
export const allAttempts = (burned: number, materials: number, base: number, attempts: number): number => burned + materials + base * attempts;
