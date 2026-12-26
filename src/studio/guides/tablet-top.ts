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
const chaos = (price: Row['price']) => price.currency === 'divine' ? price.amount * 25.7 : price.amount;

export const topRows = snapshot.rows
  .map(row => ({ ...row, url: trade(row), chaos: chaos(row.price) }))
  .sort((a, b) => b.chaos - a.chaos);

export const topDate = snapshot.date;
