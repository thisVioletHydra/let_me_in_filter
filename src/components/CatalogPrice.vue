<template>
  <b class="catalog-price" :title="price ? price.unit + ' Orb' : 'Нет котировки'">
    {{ formatPrice(price?.amount) }}
    <img v-if="price" :src="moneyIcons[price.unit]" :alt="price.unit" width="17" height="17">
  </b>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { computed } from 'vue';
import { displayPrice } from '#market/economy';
import { formatPrice, moneyIcons } from '../composables/use-studio-prices.ts';

const props = defineProps<{ divines: number | undefined, rates: ExchangeRates | undefined }>();
const price = computed(() => displayPrice(props.divines, props.rates));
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
</style>
