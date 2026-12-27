import snapshot from '../../data/tablet-top.json' with { type: 'json' };
import data from '../../data/tablet-mods.json' with { type: 'json' };

type Row = typeof snapshot.rows[number];

const prefixes: string[] = [...data.prefixes, ...data.otherPrefixes].map(mod => mod.en.toLowerCase());
const words = (text: string): string[] => text.toLowerCase().replaceAll('#', '').match(/[a-z]+/gu) ?? [];

// A tablet holds two prefixes and two suffixes. Every own property of a type is a suffix.
export function isPrefix(stat: string) {
  const wanted = words(stat);

  return prefixes.some(prefix => wanted.every(word => words(prefix).includes(word)));
}

// The same search the price was read from: full tablets only, cheapest first.
function trade(row: Row) {
  const stats = [
    { id: 'pseudo.pseudo_number_of_uses_remaining', value: { min: snapshot.uses } },
    ...row.mods.map(mod => ({ id: 'explicit.stat_' + mod.id, ...(mod.min > 0 ? { value: { min: mod.min } } : {}) })),
  ];
  const query = {
    type: row.item,
    status: { option: 'securable' },
    stats: [{ type: 'and', filters: stats }],
    filters: { type_filters: { filters: { rarity: { option: 'nonunique' } } } },
  };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(snapshot.league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}

// 26.12.2026: 1 Div was 25.7 Chaos, the same day the prices were read.
const divines = (price: Row['price']) => price.currency === 'divine' ? price.amount : price.amount / 25.7;

// How many times a tablet with these properties costs more than an ordinary tablet of its type.
// It is frozen at the day it was measured, so it ages slower than a price does.
const multiplier = (row: Row) => divines(row.price) / (snapshot.base.divine as Record<string, number>)[row.item];

// From this many times «Все хотят», then «Хорошо берут», the rest is «Мусор».
export const wanted = 20;
export const liked = 8;

export const topRows = snapshot.rows
  .map(row => ({ ...row, url: trade(row), times: multiplier(row) }))
  .sort((a, b) => b.times - a.times);

export const topDate = snapshot.date;
export const storedBase: { chaos: number, divine: Record<string, number> } = snapshot.base;
