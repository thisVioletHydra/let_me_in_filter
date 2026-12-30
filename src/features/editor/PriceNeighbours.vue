<template>
  <div v-if="rows.length > 1" class="card neighbours">
    <div class="card-top">
      <div><h2>Рядом по цене</h2></div>
      <span class="neighbours-note">соседи в пуле «{{ poolName }}»</span>
    </div>
    <ol>
      <li v-for="row in rows" :key="row.key" :data-peek="row.name">
        <button type="button" :class="{ current: row.current }" :disabled="row.target === undefined" @click="row.target && emit('choose', row.target)">
          <b class="neighbour-rank">№{{ row.rank }}</b>
          <img draggable="false" v-if="spriteFor(row.name)" :src="spriteFor(row.name)" alt="" width="20" height="20" loading="lazy">
          <span class="neighbour-name">{{ row.name }}<small v-if="row.level !== undefined"> · ур. {{ row.level }}</small></span>
          <span class="neighbour-tier" :style="{ color: tierColors[row.tier] }">{{ row.tier }}</span>
          <span class="neighbour-price">{{ money(row.divines) }} <img draggable="false" :src="moneyIcons[unit]" alt="" width="13" height="13"></span>
        </button>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { Market, Quote } from '#market/snapshot';
import type { TierItem } from '../../market/price-tiers.ts';

import { computed } from 'vue';
import { command, marketGroup, tags } from '#filter/core/studio';
import { marketPools, poolLabels, pooledTier } from '#market/tiers';
import { poolPlace } from '../../market/pool-place.ts';
import { formatPrice, moneyIcons } from '../../shared/studio/use-studio-prices.ts';

const props = defineProps<{
  quote: Quote | undefined,
  market: Market | undefined,
  rules: Rule[],
  unit: keyof typeof moneyIcons,
  convertPrice: (divines: number | undefined) => number | undefined,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ choose: [item: TierItem] }>();

const reach = 2;
const tierColors: Record<string, string> = { SSS: 'rgb(255 0 255)', SS: 'rgb(60 130 255)', S: 'rgb(255 70 30)' };

const pools = computed(() => props.market ? marketPools(props.market.quotes) : undefined);
const place = computed(() => props.quote && pools.value ? poolPlace(pools.value, props.quote) : undefined);
const poolName = computed(() => place.value ? poolLabels[place.value.pool] ?? place.value.pool : '');

function ruleFor(name: string, level: number | undefined): Rule | undefined {
  return props.rules.find((rule) => marketGroup(rule) !== undefined
    && tags(rule, 'BaseType').includes(name)
    && (level === undefined || command(rule, 'GemLevel') === `== ${level}`));
}

// A few pricier and cheaper items from the same pool show what sits next to the item's tier border.
const rows = computed(() => {
  if (place.value === undefined)
    return [];

  const { sorted, index, cutoffs } = place.value;

  return sorted.slice(Math.max(0, index - reach), index + reach + 1).map((quote, offset) => {
    const rule = ruleFor(quote.name, quote.gemLevel);

    return {
      key: `${quote.name}:${quote.gemLevel ?? ''}`,
      rank: Math.max(0, index - reach) + offset + 1,
      name: quote.name,
      level: quote.gemLevel,
      divines: quote.divines,
      tier: pooledTier(quote.divines, cutoffs),
      current: quote === sorted[index],
      target: rule ? { rule, name: quote.name } : undefined,
    };
  });
});

function money(divines: number): string {
  return formatPrice(props.convertPrice(divines));
}
</script>

<style scoped>
.neighbours ol { display: grid; gap: 2px; margin: 0; padding: 0 0 4px; list-style: none; }
.neighbours-note { font-size: 12px; color: var(--muted); }
.neighbours button { display: grid; grid-template-columns: 34px 20px minmax(0, 1fr) 34px auto; align-items: center; gap: 8px; inline-size: 100%; padding: 2px 8px; border: 0; border-radius: 8px; background: transparent; color: var(--text); font-size: 12.5px; text-align: left; cursor: pointer; }
.neighbours button:hover:not(:disabled) { background: var(--panel-raised); }
.neighbours button:disabled { cursor: default; opacity: .6; }
.neighbours button.current { background: var(--panel-raised); outline: 1px solid #6d7fb3; outline-offset: -1px; }
.neighbour-rank { font-size: 11px; color: var(--muted); font-weight: 600; }
.neighbour-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.neighbour-name small { color: var(--muted); }
.neighbour-tier { font-weight: 800; font-size: 11px; color: var(--muted); }
.neighbour-price { display: inline-flex; align-items: center; gap: 3px; font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
