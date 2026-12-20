<template>
  <b class="catalog-price" :title="price ? price.unit + ' Orb' : 'Нет котировки'">
    <span v-if="compact">{{ parts.whole }}<small>{{ parts.fraction }}</small></span>
    <template v-else>{{ formatPrice(price?.amount) }}</template>
    <img draggable="false" v-if="price" :src="moneyIcons[price.unit]" :alt="price.unit" width="17" height="17">
    <abbr v-if="compact && price" :class="price.unit" aria-hidden="true">{{ labels[price.unit] }}</abbr>
  </b>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { computed } from 'vue';
import { displayPrice } from '#market/economy';
import { formatPrice, moneyIcons, priceParts } from '../../composables/use-studio-prices.ts';

const props = defineProps<{ compact?: boolean, divines: number | undefined, rates: ExchangeRates | undefined }>();
const labels = { Chaos: 'C', Exalted: 'EX', Divine: 'DIV' };
const price = computed(() => displayPrice(props.divines, props.rates));
const parts = computed(() => priceParts(price.value?.amount));
</script>

<style scoped>
.catalog-price {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.catalog-price small { font-size: .72em; }
abbr { font-size: 10px; font-weight: 800; }
.Chaos { color: #91daff; }
.Exalted { color: #ffcb77; }
.Divine { color: #d6b5ff; }
</style>
