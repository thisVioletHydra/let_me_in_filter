<template>
  <p v-if="divines !== undefined && divines > 0" class="amount">≈ <CatalogPrice :divines="divines" :rates="rates" /></p>
  <p v-else-if="estimate" class="amount">≈ <CatalogPrice :divines="estimate.divines" :rates="rates" /></p>
  <p v-else class="none"><span lang="en">{{ note?.en ?? 'No price on poe.ninja' }}</span> · <span lang="ru">{{ note?.ru ?? 'Нет цены на poe.ninja' }}</span></p>
  <p v-if="divines !== undefined && divines > 0" class="source">poe.ninja<template v-if="date"> · снимок {{ date }}</template></p>
  <p v-else-if="estimate" class="source">Ориентир без учёта модов, не poe.ninja · {{ estimate.date }} · сверь на трейде</p>
  <p v-if="traded" class="traded" title="Сколько игроки обменяли в самой игре и по какому курсу. Отдельный источник: история биржи GGG">
    <span>Биржа за {{ traded.hours }} ч:</span> ≈ <CatalogPrice :divines="traded.divines" :rates="rates" /> <span>· {{ units }} шт</span>
  </p>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy.ts';
import type { Traded } from '#market/exchange.ts';

import { computed } from 'vue';

import CatalogPrice from '../components/CatalogPrice.vue';

const props = defineProps<{
  divines: number | undefined,
  rates: ExchangeRates | undefined,
  fetchedAt?: string,
  estimate?: { divines: number, date: string },
  note?: { en?: string, ru?: string },
  traded?: Traded & { hours: number },
}>();
const date = computed(() => props.fetchedAt ? new Date(props.fetchedAt).toLocaleDateString('ru-RU') : '');
const units = computed(() => new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 }).format(props.traded?.units ?? 0));
</script>

<style scoped>
p { margin: 0; line-height: 1.5; }
.amount { font-size: 19px; font-weight: 700; color: var(--text); }
.none { color: var(--muted); }
.source { font-size: 11.5px; color: var(--quiet); }
.traded { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-block-start: 4px; font-size: 12.5px; color: var(--muted); }
</style>
