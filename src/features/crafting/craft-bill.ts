// What the craft has cost so far, for the screen. The arithmetic is in #market/cost.ts.
import type { Ref } from 'vue';
import type { Spent } from '#market/cost.ts';
import type { Market } from '#market/snapshot.ts';

import { computed } from 'vue';
import { costRows, costSum, runningTotal } from '#market/cost.ts';

export function useCraftBill(market: () => Market | undefined, spent: Ref<Spent>) {
  const totalWith = (before: number | undefined, name: string) => runningTotal(market(), before, name);
  const spentTotal = computed(() => Object.values(spent.value).reduce((sum, count) => sum + count, 0));
  const rows = computed(() => costRows(market(), spent.value));
  const materials = computed(() => costSum(rows.value));
  const priceDate = computed(() => {
    const found = market();

    return found === undefined ? '' : new Date(found.fetchedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  });

  return { totalWith, spentTotal, rows, materials, priceDate };
}
