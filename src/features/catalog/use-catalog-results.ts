import type { ComputedRef, Ref } from 'vue';
import type { Rule } from '#filter/core/studio';
import type { Market } from '#market/snapshot';
import type { CatalogItem } from '../../shared/catalog/catalog.ts';

import { computed } from 'vue';
import { marketGroup } from '#filter/core/studio';
import { catalogPrice, comparePrices, gemLevel, mechanics, searchTerms, tierRank } from '../../shared/catalog/catalog.ts';
import { parseLookup } from '../../shared/studio/extractor.ts';

type ListedItem = CatalogItem & { price: number | undefined, level: number | undefined, tier: string | undefined, color: string | undefined };

type CatalogResultsOptions = {
  items: ComputedRef<ListedItem[]>,
  scoped: ComputedRef<ListedItem[]>,
  group: Ref<string>,
  query: Ref<string>,
  effect: Ref<string>,
  status: Ref<string>,
  tier: Ref<string>,
  order: Ref<'desc' | 'asc'>,
  rules: () => Rule[],
  market: () => Market | undefined,
  ruleStatus: (rule: Rule) => string,
};

// Search, filters and sorting of the tile list.
export function useCatalogResults({ items, scoped, group, query, effect, status, tier, order, rules, market, ruleStatus }: CatalogResultsOptions) {
  const effects = computed(() => mechanics.filter((tag) => scoped.value.some((item) => item.text.includes(searchTerms(tag)[0]))));
  const terms = computed(() => {
    const raw = query.value.trim().toLowerCase();
    if (/^#\d+$/u.test(raw))
      return [];

    const words = searchTerms(raw);
    if (items.value.some((item) => words.every((word) => item.text.includes(word))))
      return words;

    return searchTerms(parseLookup(raw, rules()).name);
  });
  const results = computed(() => {
    const words = [...terms.value, ...searchTerms(effect.value)];
    const ruleNumber = /^#(\d+)$/u.exec(query.value.trim());
    const matches = scoped.value.flatMap((item) => {
      if (words.some((word) => !item.text.includes(word)))
        return [];

      if (status.value === 'none')
        return !ruleNumber && !tier.value && item.rules.length === 0 ? [item] : [];

      if (!tier.value && !status.value && !ruleNumber)
        return [item];

      const matching = item.rules.filter((rule) => {
        if (ruleNumber && rules()[Number(ruleNumber[1]) - 1] !== rule)
          return false;

        const sameTier = !tier.value || marketGroup(rule)?.tier === tier.value;

        return sameTier && (!status.value || ruleStatus(rule) === status.value);
      });

      return matching.length ? [{ ...item, rules: matching, price: catalogPrice(item, market(), matching[0]), level: gemLevel(matching[0]) }] : [];
    });

    // History keeps its own order: the latest item first.
    if (group.value === 'Недавние')
      return matches;

    // Items without a price go last, by market tier among themselves.
    matches.sort((a, b) => comparePrices(a.price, b.price, order.value === 'desc') || tierRank(a.tier) - tierRank(b.tier));

    if (terms.value.length === 0)
      return matches;

    const term = query.value.trim().toLowerCase();

    return matches.sort((a, b) => Number(b.title.includes(term)) - Number(a.title.includes(term)));
  });

  return { effects, terms, results };
}
