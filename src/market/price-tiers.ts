import type { ComputedRef, Ref } from 'vue';
import type { FilterDocument, Rule } from '#filter/core/studio.ts';

import { computed, ref } from 'vue';
import { command, marketGroup, tags } from '#filter/core/studio.ts';

// Placeholder for rules that match by conditions only, never a real base type.
export const conditionalItem = 'Предмет по условиям';

// The S series across every mechanic, so the most valuable drops can be reviewed in one list.
export const priceTiers = ['SSS', 'SS', 'S'] as const;

export type TierItem = { rule: Rule, name: string };

function itemsOf(rule: Rule): string[] {
  const bases = tags(rule, 'BaseType');

  return bases.length ? bases : [tags(rule, 'Class')[0] ?? conditionalItem];
}

// Pinnacle Keys have a class-specific green market rule preceding the ordinary same-name
// rule for other classes. They represent one quote, not two market item rows.
function marketTierItems(rules: Rule[]): TierItem[] {
  const entries = rules.flatMap((rule) => itemsOf(rule).map((name) => ({ rule, name })));
  const overrides = new Map<string, Rule>();
  const ordinary = new Set<string>();
  const identity = ({ rule, name }: TierItem) => JSON.stringify([marketGroup(rule), name]);
  const isKey = (rule: Rule) => command(rule, 'Class') === '== "Pinnacle Keys"' && marketGroup(rule) !== undefined;

  for (const item of entries) {
    if (isKey(item.rule))
      overrides.set(identity(item), item.rule);
    else
      ordinary.add(identity(item));
  }

  return entries.filter((item) => {
    const key = identity(item);
    const override = overrides.get(key);
    if (override === undefined || !ordinary.has(key))
      return true;

    return override.enabled ? item.rule === override : item.rule !== override;
  });
}

export function statusTotals(rules: Rule[], statusOf: (rule: Rule) => 'show' | 'hide' | 'off', byItem: boolean) {
  const counts = { all: 0, show: 0, hide: 0, off: 0 };

  const entries = byItem ? marketTierItems(rules).map(({ rule }) => rule) : rules;

  for (const rule of entries) {
    counts.all++;
    counts[statusOf(rule)]++;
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
    marketTierItems(draft.value.rules.filter((rule) => marketGroup(rule)?.tier === tier)).length,
  ])));
  // In a price tier every item gets its own row: one rule often bundles several bases.
  const tierItems = computed<TierItem[] | undefined>(() => libraryCategory.value.startsWith('tier:') && !query.value.trim()
    ? marketTierItems(visibleRules.value)
    : undefined);

  // A price tier opens as one pool of tiles; picking an item swaps the pool for that rule's editor.
  const galleryOpen = ref(false);

  return { galleryOpen, tierItemCounts, tierItems };
}
