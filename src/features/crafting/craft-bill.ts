// What the craft has cost so far, priced by the market snapshot.
import { computed } from 'vue';
import type { Ref } from 'vue';

import type { Market } from '#market/snapshot.ts';

export const amount = (value: number): string => value.toLocaleString('ru', { maximumFractionDigits: value < 1 ? 3 : 1 });

export function useCraftBill(market: () => Market | undefined, spent: Ref<Record<string, number>>) {
  const priceOf = (name: string) => market()?.quotes.find(quote => quote.name === name)?.divines;
  const spentTotal = computed(() => Object.values(spent.value).reduce((sum, count) => sum + count, 0));
  const rows = computed(() => Object.entries(spent.value).map(([name, count]) => {
    const price = priceOf(name);

    return { name, count, cost: price === undefined ? undefined : price * count };
  }));
  const materials = computed(() => rows.value.reduce((sum, row) => sum + (row.cost ?? 0), 0));
  const priceDate = computed(() => {
    const found = market();

    return found === undefined ? '' : new Date(found.fetchedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  });

  return { priceOf, spentTotal, rows, materials, priceDate };
}
