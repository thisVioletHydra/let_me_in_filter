<template>
  <div class="market">
    <a :href="craftTrade(base, league, language, white)" target="_blank" rel="noopener">
      <span>База {{ entryCount ? '· лотов ' + entryCount : '' }} <ArrowUpRight /></span>
      <strong>{{ entryPrice ?? 'Сравнить' }}</strong>
    </a>
    <div v-if="snapshot">
      <span>Расходники до перековки</span>
      <strong>≈ {{ div(budget - successCost) }}</strong>
      <small v-if="successCost">Только при попадании ещё {{ div(successCost) }}</small>
      <small v-else>Без цены основы</small>
    </div>
    <a :href="craftTrade(base, league, language, white, true)" target="_blank" rel="noopener">
      <span>Готовые {{ endCount ? '· лотов ' + endCount : '' }} <ArrowUpRight /></span>
      <strong>{{ endPrice ?? 'Сравнить' }}</strong>
    </a>
  </div>
  <small>Instant Buyout · {{ league }}{{ snapshot ? ` · ${craftPriced} · цены объявлений и курс poe.ninja. У выставленных вещей могут быть дополнительные свойства. Продажи не подтверждены.` : '' }}</small>
</template>

<script setup lang="ts">
import { craftPriced } from '../../data/price-dates.ts';
import type { ClientLanguage, CraftBase } from '../../studio/crafting/trade.ts';

import { ArrowUpRight } from 'lucide-vue-next';
import { computed } from 'vue';
import { div } from '../../studio/crafting/materials.ts';
import { craftTrade } from '../../studio/crafting/trade.ts';

const props = defineProps<{
  base: CraftBase
  language: ClientLanguage
  league: string
  white: boolean
  snapshot: boolean
  budget: number
  successCost: number
}>();

function quote<T>(magic: T, normal?: T) {
  if (props.snapshot === false) return undefined;

  return props.white ? normal : magic;
}

const entryPrice = computed(() => quote(props.base.prices, props.base.whitePrice));
const entryCount = computed(() => quote(props.base.offers, props.base.whiteOffers));
const endPrice = computed(() => quote(props.base.finishPrice, props.base.whiteFinish));
const endCount = computed(() => quote(props.base.offersEnd, props.base.whiteCount));
</script>

<style scoped>
.market span { display:flex; align-items:center; gap:10px }
.market a { color:#9ccaff; text-decoration:none }
.market a:hover { color:white }
small { font-size:13px; color:#adbed5 }
svg { width:17px; height:17px }
.market { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,195px),1fr)); margin:18px 0 6px; gap:12px }
.market a,.market>div { border-radius:12px; padding:14px 18px; display:grid; gap:3px; background:#202e43; width:auto; font-size:14px }
.market a:hover { background:#2b3c55 }
.market strong { color:#ffdaa1; font-size:19px }
</style>
