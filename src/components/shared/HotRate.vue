<template>
  <div class="rate">
    <button type="button" :aria-expanded="open" :aria-label="`×${text}, примерная цена ${approximate.amount} ${approximate.unit}`" @click="open = !open">×{{ text }}</button>
    <span class="approximate" :class="{ open }">≈ <Money :unit="approximate.unit" label>{{ approximate.amount }}</Money></span>
    <i class="bar" aria-hidden="true"><i :style="{ width: share }" /></i>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

import { approximatePrice, roundShort } from '../../studio/guides/approximate-price.ts';
import Money from './Money.vue';

// A frozen multiplier: how many times the thing costs more than its ordinary base. The price on hover is that
// multiplier times today's base price in divine.
const { times, base, chaos, max } = defineProps<{ times: number, base: number, chaos: number, max: number }>();
const open = ref(false);
const text = computed(() => roundShort(times).toLocaleString('ru'));
const approximate = computed(() => approximatePrice(times, base, chaos));
// Multipliers run from 2 to several hundred, so the bar is logarithmic.
const share = computed(() => Math.max(4, Math.log(times) / Math.log(max) * 100) + '%');
</script>

<style scoped>
.rate { display: grid; justify-items: end; min-width: 0; }
button { padding: 0; border: 0; background: none; color: #ffd18b; font: inherit; font-size: 24px; font-weight: 750; font-variant-numeric: tabular-nums; cursor: pointer; }
.approximate { display: inline-flex; align-items: center; gap: 3px; visibility: hidden; color: var(--muted); font-size: 12px; white-space: nowrap; }
.rate:hover .approximate, button:focus-visible + .approximate, .approximate.open { visibility: visible; }
.bar { width: 100%; height: 5px; margin: 2px 0; border-radius: 99px; background: var(--panel-raised); }
.bar i { display: block; height: 100%; margin-left: auto; border-radius: 99px; background: var(--accent); }
</style>
