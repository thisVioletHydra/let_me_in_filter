import type { ComputedRef, Ref } from 'vue';
import type { FilterDocument, Rule } from '#filter/core/studio.ts';

import { computed, ref } from 'vue';
import { marketGroup, tags } from '#filter/core/studio.ts';

// Placeholder for rules that match by conditions only, never a real base type.
export const conditionalItem = 'Предмет по условиям';

// The S series across every mechanic, so the most valuable drops can be reviewed in one list.
export const priceTiers = ['SSS', 'SS', 'S'] as const;

export type TierItem = { rule: Rule, name: string };

function itemsOf(rule: Rule): string[] {
  const bases = tags(rule, 'BaseType');

  return bases.length ? bases : [tags(rule, 'Class')[0] ?? conditionalItem];
}

export function statusTotals(rules: Rule[], statusOf: (rule: Rule) => 'show' | 'hide' | 'off', byItem: boolean) {
  const counts = { all: 0, show: 0, hide: 0, off: 0 };

  for (const rule of rules) {
    const weight = byItem ? itemsOf(rule).length : 1;
    counts.all += weight;
    counts[statusOf(rule)] += weight;
  }

  return counts;
}

type PriceTierOptions = {
  draft: Ref<FilterDocument>,
  libraryCategory: ComputedRef<string>,
  visibleRules: ComputedRef<Rule[]>,
  query: Ref<string>,
};

export function usePriceTiers({ draft, libraryCategory, visibleRules, query }: PriceTierOptions) {
  const tierItemCounts = computed(() => new Map(priceTiers.map((tier) => [
    tier,
    draft.value.rules.filter((rule) => marketGroup(rule)?.tier === tier).reduce((total, rule) => total + itemsOf(rule).length, 0),
  ])));
  // In a price tier every item gets its own row: one rule often bundles several bases.
  const tierItems = computed<TierItem[] | undefined>(() => libraryCategory.value.startsWith('tier:') && !query.value.trim()
    ? visibleRules.value.flatMap((rule) => itemsOf(rule).map((name) => ({ rule, name })))
    : undefined);

  // A price tier opens as one pool of tiles; picking an item swaps the pool for that rule's editor.
  const galleryOpen = ref(false);

  return { galleryOpen, tierItemCounts, tierItems };
}
