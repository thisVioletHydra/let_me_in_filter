import snapshot from '../../data/gem-prices.json' with { type: 'json' };

export type GemKind = 'skill' | 'spirit';
export type GemPrice = { amount: number, currency: string, count: number };
export type GemRow = typeof snapshot.rows[number];

export const gemDate: string = snapshot.date;

// The two variants players corrupt for: level 21 with quality 20, level 20 with quality 23.
export const gemVariants = [
  { key: 'main', label: '21/20', level: 21, quality: 20 },
  { key: 'alt', label: '20/23', level: 20, quality: 23 },
] as const;

export type GemVariant = typeof gemVariants[number];

// The same search the price was read from, cheapest first.
export function gemTrade(name: string, { level, quality }: GemVariant): string {
  const query = {
    type: name,
    status: { option: 'securable' },
    filters: {
      type_filters: { filters: { quality: { min: quality } } },
      misc_filters: { filters: { gem_level: { min: level }, gem_sockets: { min: 5 } } },
    },
  };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(snapshot.league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}

// A price is kept only when this many sellers stand close to it: the fourth cheapest lot of the first group
// whose dearest lot is at most 1.6 times its cheapest. Anything thinner is null in the data.
export const gemSellers = 4;

// What a finished gem is compared with: an uncut gem of level 20 on poe.ninja, stored for the day the lots were read.
export const gemBase = snapshot.base;

// From this many times «Все хотят», then «Хорошо берут», the rest is «Мусор».
export const gemWanted = 4;
export const gemLiked = 2;

export const gemTimes = (price: GemPrice, kind: GemKind) => price.amount / snapshot.base[kind].divines;

const worth = (price: GemPrice | null) => price?.amount ?? 0;

// Ten most expensive of one kind by 21/20 (all prices are in divine, so the order by price is the order by multiplier). Gems priced like the tenth one stay, so a tie is not cut at random.
export function topGems(kind: GemKind): GemRow[] {
  const sorted = snapshot.rows.filter(row => row.kind === kind).sort((a, b) => worth(b.main) - worth(a.main));
  const tenth = sorted[9] ?? sorted.at(-1);

  return tenth ? sorted.filter(row => worth(row.main) >= worth(tenth.main)) : [];
}
