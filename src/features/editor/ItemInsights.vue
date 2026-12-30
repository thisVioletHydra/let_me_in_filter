<template>
  <div class="item-insights">
    <template v-if="insight">
      <span><b>№{{ insight.rank }}</b> из {{ insight.size }} в пуле «{{ insight.pool }}»</span>
      <span v-if="insight.ratio !== undefined"><b>×{{ formatPrice(insight.ratio) }}</b> медианы пула</span>
      <span v-if="insight.next">до {{ insight.next.tier }} ещё <b>{{ money(insight.next.missing) }}</b> {{ unit }}</span>
      <span v-else>самый дорогой тир</span>
    </template>
    <span v-else class="muted">Нет котировки poe.ninja</span>
    <a :href="poedbUrl" target="_blank" rel="noopener noreferrer">poe2db ↗</a>
    <a :href="wikiUrl" target="_blank" rel="noopener noreferrer">Wiki ↗</a>
  </div>
</template>

<script setup lang="ts">
import type { Market, Quote } from '#market/snapshot';

import { computed } from 'vue';
import { marketPools, poolLabels, pooledTier, tiers } from '#market/tiers';
import { poolPlace } from '../../market/pool-place.ts';
import { formatPrice } from '../../shared/studio/use-studio-prices.ts';

const props = defineProps<{
  name: string,
  quote: Quote | undefined,
  market: Market | undefined,
  unit: string,
  convertPrice: (divines: number | undefined) => number | undefined,
}>();

const pools = computed(() => props.market ? marketPools(props.market.quotes) : undefined);

// Where the item stands in its own pool: rank, distance from the median, and what the next tier still needs.
const insight = computed(() => {
  const quote = props.quote;
  if (quote === undefined || pools.value === undefined)
    return undefined;

  const place = poolPlace(pools.value, quote);
  if (place === undefined)
    return undefined;

  const { pool, sorted, index, cutoffs, scale } = place;
  const tierIndex = tiers.findIndex(([tier]) => tier === pooledTier(quote.divines, cutoffs));

  return {
    pool: poolLabels[pool] ?? pool,
    rank: index + 1,
    size: sorted.length,
    ratio: scale.kind === 'median' && scale.median > 0 ? quote.divines / scale.median : undefined,
    next: tierIndex > 0 ? { tier: tiers[tierIndex - 1][0], missing: cutoffs[tierIndex - 1] - quote.divines } : undefined,
  };
});

// poe2db addresses items by name with spaces as underscores and apostrophes dropped.
const slug = computed(() => props.name.replaceAll(/['’]/gu, '').replaceAll(' ', '_'));
const poedbUrl = computed(() => `https://poe2db.tw/us/${encodeURIComponent(slug.value)}`);
const wikiUrl = computed(() => `https://www.poe2wiki.net/wiki/${encodeURIComponent(props.name.replaceAll(' ', '_'))}`);

function money(divines: number): string {
  return formatPrice(props.convertPrice(divines));
}
</script>

<style scoped>
.item-insights { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; min-inline-size: 0; font-size: 12.5px; color: var(--muted); }
.item-insights b { color: var(--text); font-weight: 700; }
.item-insights a { color: var(--accent, var(--accent)); text-decoration: none; }
.item-insights a:hover { text-decoration: underline; }
</style>
