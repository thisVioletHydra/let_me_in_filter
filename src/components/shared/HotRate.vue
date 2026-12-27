<template>
  <div class="rate" :class="{ compact }">
    <button type="button" :aria-expanded="open" :aria-label="`×${text}, примерная цена ${approximate.amount} ${approximate.unit}`" @click="open = !open">×{{ text }}</button>
    <span class="approximate" :class="{ open }">≈ <Money :unit="approximate.unit" label>{{ approximate.amount }}</Money><slot /></span>
    <i v-if="!compact" class="bar" aria-hidden="true"><i :style="{ width: share }" /></i>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

import Money from './Money.vue';

// A frozen multiplier: how many times the thing costs more than its ordinary base. The price on hover is that
// multiplier times today's base price in divine.
// `compact` has no bar, so it needs no `max`, and the price floats over the page instead of holding a line.
const { times, base, chaos, max, compact = false } = defineProps<{ times: number, base: number, chaos: number, max?: number, compact?: boolean }>();
const open = ref(false);
const round = (value: number) => value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
const text = computed(() => round(times).toLocaleString('ru'));
const approximate = computed(() => {
  const divines = times * base;

  return divines >= 1
    ? { unit: 'Divine' as const, amount: round(divines) }
    : { unit: 'Chaos' as const, amount: round(divines * chaos) };
});
// Multipliers run from 2 to several hundred, so the bar is logarithmic.
const share = computed(() => Math.max(4, Math.log(times) / Math.log(max ?? times) * 100) + '%');
</script>

<style scoped>
.rate { display: grid; justify-items: end; min-width: 0; }
button { padding: 0; border: 0; background: none; color: #ffd18b; font: inherit; font-size: 24px; font-weight: 750; font-variant-numeric: tabular-nums; cursor: pointer; }
.approximate { display: inline-flex; align-items: center; gap: 3px; visibility: hidden; color: var(--muted); font-size: 12px; white-space: nowrap; }
.rate:hover .approximate, button:focus-visible + .approximate, .approximate.open { visibility: visible; }
.compact { position: relative; }
.compact .approximate { position: absolute; z-index: 2; top: 100%; right: 0; padding: 4px 10px; border: 1px solid var(--stroke); border-radius: 10px; background: var(--panel-raised); }
.bar { width: 100%; height: 5px; margin: 2px 0; border-radius: 99px; background: var(--panel-raised); }
.bar i { display: block; height: 100%; margin-left: auto; border-radius: 99px; background: var(--accent); }
</style>
