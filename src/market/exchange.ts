import { isRecord } from './is-record.ts';

// What players actually swapped on the in-game Currency Exchange, from GGG's public hourly history.
// A second source next to poe.ninja: it never changes tiers or the filter.
export type Traded = { divines: number, units: number };
// Item key → [units traded, their total value in divines] within one hour.
export type ExchangeHour = { hour: number, items: Record<string, [number, number]> };
export type Exchange = { league: string, to: string, hours: number, items: Record<string, Traded> };
export type HourMarket = { pair: [string, string], volume: Record<string, number> };

const anchors = ['Divine Orb', 'Exalted Orb', 'Chaos Orb'];

export function exchangeKey(name: string, gemLevel?: number): string {
  return gemLevel === undefined ? name : `${name}|${gemLevel}`;
}

// «Uncut Skill Gem (Level 14)» is quoted by its level, like in the poe.ninja snapshot.
export function keyOfBaseName(name: string): string {
  const level = /^(Uncut (?:Skill|Spirit|Support) Gem) \(Level (\d+)\)$/u.exec(name);

  return level ? exchangeKey(level[1] ?? name, Number(level[2])) : name;
}

export function readMarkets(payload: unknown, league: string): { next: number, markets: HourMarket[] } {
  if (!isRecord(payload) || typeof payload.next_change_id !== 'number' || !Array.isArray(payload.markets))
    throw new Error('Unexpected currency exchange response');

  const markets: HourMarket[] = [];
  for (const entry of payload.markets as unknown[]) {
    if (!isRecord(entry) || entry.league !== league)
      continue;

    if (!Array.isArray(entry.market_pair) || !isRecord(entry.volume_traded))
      continue;

    const [first, second] = entry.market_pair as unknown[];
    if (typeof first === 'string' && typeof second === 'string')
      markets.push({ pair: [first, second], volume: entry.volume_traded as Record<string, number> });
  }

  return { next: payload.next_change_id, markets };
}

// Only swaps against Divine, Exalted or Chaos give a price; the last two are converted at the same hour's rate.
export function hourItems(markets: HourMarket[], keys: ReadonlyMap<string, string>): ExchangeHour['items'] {
  const trades = markets.flatMap(({ pair: [first, second], volume }) => {
    const a = keys.get(first);
    const b = keys.get(second);
    const x = volume[first] ?? 0;
    const y = volume[second] ?? 0;

    return a !== undefined && b !== undefined && x > 0 && y > 0 ? [{ a, b, x, y }] : [];
  });

  const rates = new Map([['Divine Orb', 1]]);
  for (const { a, b, x, y } of trades) {
    if (a === 'Divine Orb' && anchors.includes(b))
      rates.set(b, x / y);
    else if (b === 'Divine Orb' && anchors.includes(a))
      rates.set(a, y / x);
  }

  const items: ExchangeHour['items'] = {};
  const add = (key: string, units: number, value: number) => {
    const sum = items[key] ??= [0, 0];
    sum[0] += units;
    sum[1] += value;
  };

  for (const { a, b, x, y } of trades) {
    // An anchor is priced by its Divine pair; anything else by whichever anchor it was swapped for.
    for (const [item, other, units, paid] of [[a, b, x, y], [b, a, y, x]] as const) {
      const rate = rates.get(other);
      if (rate === undefined || !anchors.includes(other))
        continue;

      const own = rates.get(item);
      add(item, units, own === undefined ? paid * rate : units * own);
    }
  }

  return items;
}

// The middle of the hourly rates, weighted by how much was traded: one absurd swap cannot move it.
function typicalPrice(samples: [number, number][], units: number): number {
  const sorted = samples.toSorted(([, a], [, b]) => a - b);
  let seen = 0;
  for (const [count, price] of sorted) {
    seen += count;
    if (seen * 2 >= units)
      return price;
  }

  return 0;
}

export function summarize(league: string, hours: ExchangeHour[]): Exchange {
  const samples = new Map<string, [number, number][]>();
  for (const { items } of hours) {
    for (const [key, [units, value]] of Object.entries(items)) {
      const list = samples.get(key) ?? [];
      list.push([units, value / units]);
      samples.set(key, list);
    }
  }

  const last = Math.max(...hours.map(({ hour }) => hour));
  const items = [...samples].map(([key, list]) => {
    const units = list.reduce((sum, [count]) => sum + count, 0);

    return [key, { divines: Number(typicalPrice(list, units).toPrecision(4)), units }] as const;
  });

  // `to` is the end of the last counted hour.
  return { league, to: new Date((last + 3600) * 1000).toISOString(), hours: hours.length, items: Object.fromEntries(items) };
}

function isSummary(value: Record<string, unknown>): boolean {
  const named = typeof value.league === 'string' && typeof value.to === 'string';

  return named && typeof value.hours === 'number' && isRecord(value.items);
}

export function readExchange(value: unknown): Exchange | undefined {
  return isRecord(value) && isSummary(value) ? value as Exchange : undefined;
}
