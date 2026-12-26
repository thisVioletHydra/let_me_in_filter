<template>
  <b class="catalog-price" :title="unit ? unit + ' Orb' : 'Нет котировки'">
    <slot />
    <img draggable="false" v-if="unit" :src="moneyIcons[unit]" :alt="unit" width="17" height="17">
    <abbr v-if="label && unit" :class="unit" aria-hidden="true">{{ labels[unit] }}</abbr>
  </b>
</template>

<script setup lang="ts">
import { moneyIcons } from '../../composables/use-studio-prices.ts';

// One look for every price on the site: the number, the orb and its short name.
defineProps<{ label?: boolean, unit: 'Chaos' | 'Exalted' | 'Divine' | undefined }>();
const labels = { Chaos: 'C', Exalted: 'EX', Divine: 'DIV' };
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
abbr { font-size: 10px; font-weight: 800; text-decoration: none; }
.Chaos { color: var(--accent); }
.Exalted { color: #ffcb77; }
.Divine { color: #d6b5ff; }
</style>
