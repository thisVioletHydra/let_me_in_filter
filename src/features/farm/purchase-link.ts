// A ready trade search for something a strategy step tells the reader to buy.
export type Purchase = { label: string, type: string, price: string, name?: string, stats?: number[], anyStats?: number[], uses?: number };

export function purchaseLink({ type, name, stats = [], anyStats, uses }: Purchase, league = 'Conquerors of Wraeclast'): string {
  const query = {
    status: { option: 'securable' },
    name,
    type,
    // Without this a tablet search is flooded with 1-chaos uniques.
    filters: type.endsWith(' Tablet') && !name ? { type_filters: { filters: { rarity: { option: 'nonunique' } } } } : undefined,
    stats: [
      {
        type: 'and',
        filters: [
          ...uses ? [{ id: 'pseudo.pseudo_number_of_uses_remaining', value: { min: uses } }] : [],
          ...stats.map((id) => ({ id: `explicit.stat_${id}` })),
        ],
      },
      // At least one of these: the game data lists two trade ids for some stats.
      ...anyStats ? [{ type: 'count', value: { min: 1 }, filters: anyStats.map((id) => ({ id: `explicit.stat_${id}` })) }] : [],
    ],
  };

  return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }))}`;
}
