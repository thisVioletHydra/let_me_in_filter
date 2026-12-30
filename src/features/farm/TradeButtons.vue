<template>
  <ul class="buy-list">
    <li v-for="row in buy" :key="row.label">
      <a :href="link(row)" target="_blank" rel="noopener"><ShoppingBag :size="14" />{{ row.label }}<TradeMark /></a>
      <small><ItemText :text="row.price" /></small>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { Purchase } from './purchase-link.ts';

import { ShoppingBag } from 'lucide-vue-next';
import { purchaseLink } from './purchase-link.ts';

import ItemText from '../../shared/components/ItemText.vue';
import TradeMark from '../../shared/components/TradeMark.vue';

const props = defineProps<{ buy: Purchase[], league?: string }>();
const link = (row: Purchase) => purchaseLink(row, props.league);
</script>

<style scoped>
.buy-list { display:grid; gap:6px; margin:10px 0 0; padding:0; list-style:none; white-space:normal }
li { display:flex; flex-wrap:wrap; align-items:center; gap:4px 12px }
a { display:inline-flex; align-items:center; gap:6px; padding:5px 12px; border:1px solid var(--stroke); border-radius:999px; color:var(--accent); font-size:13px; font-weight:650; text-decoration:none }
a:hover { border-color:var(--accent) }
small { color:var(--muted); font-size:12px }
</style>
