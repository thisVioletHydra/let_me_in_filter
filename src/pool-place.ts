import type { Quote } from '#market/snapshot';
import type { marketPools } from '#market/tiers';

type Pools = ReturnType<typeof marketPools>;

// Finds an item's own pool and its position there, most expensive first.
export function poolPlace(pools: Pools, quote: Quote) {
  for (const [pool, { quotes, cutoffs, scale }] of pools) {
    const sorted = [...quotes].sort((first, second) => second.divines - first.divines);
    const index = sorted.findIndex(({ name, gemLevel }) => name === quote.name && gemLevel === quote.gemLevel);
    if (index !== -1)
      return { pool, sorted, index, cutoffs, scale };
  }

  return undefined;
}
