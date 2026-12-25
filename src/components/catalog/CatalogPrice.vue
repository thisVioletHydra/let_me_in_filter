<template>
  <Money :unit="price?.unit" :label="compact">
    <span v-if="compact">{{ parts.whole }}<small>{{ parts.fraction }}</small></span>
    <template v-else>{{ formatPrice(price?.amount) }}</template>
  </Money>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { computed } from 'vue';
import { displayPrice } from '#market/economy';
import { formatPrice, priceParts } from '../../composables/use-studio-prices.ts';

import Money from '../shared/Money.vue';

const props = defineProps<{ compact?: boolean, divines: number | undefined, rates: ExchangeRates | undefined }>();
const price = computed(() => displayPrice(props.divines, props.rates));
const parts = computed(() => priceParts(price.value?.amount));
</script>

<style scoped>
small { font-size: .72em; }
</style>
