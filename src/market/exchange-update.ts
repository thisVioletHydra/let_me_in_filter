import type { ExchangeHour } from './exchange.ts';

import { hourItems, keyOfBaseName, readMarkets, summarize } from './exchange.ts';
import { isRecord } from './is-record.ts';

import fsPromises from 'node:fs/promises';
import process from 'node:process';

// Adds the finished hours missing from the last 24 to pages-data/exchange.json. Run by the Pages build.
const api = 'https://web.poecdn.com/api/currency-exchange/poe2';
// Item ids of the API → English names. GGG publishes no such table, so it comes from the community data export.
const baseItems = 'https://raw.githubusercontent.com/repoe-fork/poe2/master/data/base_items.json';
const published = 'https://thisviolethydra.github.io/let_me_in_filter/exchange-hours.json';
const summaryFile = new URL('../../pages-data/exchange.json', import.meta.url);
// The hours themselves, so the next build asks GGG only for new ones. Not committed.
const hoursFile = new URL('../../pages-data/exchange-hours.json', import.meta.url);
const marketFile = new URL('../../pages-data/market.json', import.meta.url);

type Cache = { league: string, keys: Record<string, string>, hours: ExchangeHour[] };

async function get(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { 'user-agent': 'let_me_in_filter (https://github.com/thisVioletHydra/let_me_in_filter)' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok)
    throw new Error(`${response.status} for ${url}`);

  return response.json();
}

async function previous(league: string): Promise<Cache> {
  const sources = [
    () => fsPromises.readFile(hoursFile, 'utf8').then((text) => JSON.parse(text) as Cache),
    () => get(published) as Promise<Cache>,
  ];
  for (const source of sources) {
    try {
      const cache = await source();
      if (cache.league === league && Array.isArray(cache.hours) && isRecord(cache.keys))
        return cache;
    } catch {
      // No cache yet: the hours are fetched again.
    }
  }

  return { league, keys: {}, hours: [] };
}

async function update(): Promise<void> {
  const { league } = JSON.parse(await fsPromises.readFile(marketFile, 'utf8')) as { league: string };
  const cache = await previous(league);
  const current = Math.floor(Date.now() / 3_600_000) * 3600;
  const wanted = Array.from({ length: 24 }, (_, index) => current - (24 - index) * 3600);
  const hours = cache.hours.filter(({ hour }) => wanted.includes(hour));
  const keys = new Map(Object.entries(cache.keys));
  let names: Record<string, unknown> | undefined;
  let added = 0;

  try {
    for (const hour of wanted) {
      if (hours.some((entry) => entry.hour === hour))
        continue;

      const { next, markets } = readMarkets(await get(`${api}/${hour}`), league);
      // The same id back means this hour is not published yet.
      if (next === hour)
        break;

      const unknown = markets.flatMap(({ pair }) => pair).filter((id) => !keys.has(id));
      if (unknown.length) {
        names ??= await get(baseItems) as Record<string, unknown>;
        for (const id of unknown) {
          const item = names[id];
          if (isRecord(item) && typeof item.name === 'string')
            keys.set(id, keyOfBaseName(item.name));
        }
      }

      hours.push({ hour, items: hourItems(markets, keys) });
      added += 1;
    }
  } finally {
    // Whatever arrived before a failure is kept.
    const counted = hours.filter(({ items }) => Object.keys(items).length).sort((a, b) => a.hour - b.hour);
    if (counted.length) {
      await fsPromises.writeFile(hoursFile, JSON.stringify({ league, keys: Object.fromEntries(keys), hours: counted }));
      await fsPromises.writeFile(summaryFile, `${JSON.stringify(summarize(league, counted))}\n`);
    }

    console.log(`Currency exchange: ${added} new hours, ${counted.length} of 24 counted.`);
  }
}

try {
  await update();
} catch (error) {
  // The committed or cached summary stays; the site must publish even when this source is down.
  console.log(`::warning::Could not refresh the currency exchange: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 0;
}
