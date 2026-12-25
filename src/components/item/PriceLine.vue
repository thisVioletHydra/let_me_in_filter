<template>
  <p v-if="divines !== undefined && divines > 0" class="amount">≈ <CatalogPrice :divines="divines" :rates="rates" /></p>
  <p v-else-if="estimate" class="amount">≈ <CatalogPrice :divines="estimate.divines" :rates="rates" /></p>
  <p v-else class="none"><span lang="en">{{ note?.en ?? 'No price on poe.ninja' }}</span> · <span lang="ru">{{ note?.ru ?? 'Нет цены на poe.ninja' }}</span></p>
  <p v-if="divines !== undefined && divines > 0" class="source">poe.ninja<template v-if="date"> · снимок {{ date }}</template></p>
  <p v-else-if="estimate" class="source">Ориентир без учёта модов, не poe.ninja · {{ estimate.date }} · сверь на трейде</p>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { computed } from 'vue';

import CatalogPrice from '../catalog/CatalogPrice.vue';

const props = defineProps<{
  divines: number | undefined,
  rates: ExchangeRates | undefined,
  fetchedAt?: string,
  estimate?: { divines: number, date: string },
  note?: { en?: string, ru?: string },
}>();
const date = computed(() => props.fetchedAt ? new Date(props.fetchedAt).toLocaleDateString('ru-RU') : '');
</script>

<style scoped>
p { margin: 0; line-height: 1.5; }
.amount { font-size: 19px; font-weight: 700; color: var(--text); }
.none { color: var(--muted); }
.source { font-size: 11.5px; color: var(--quiet); }
</style>
