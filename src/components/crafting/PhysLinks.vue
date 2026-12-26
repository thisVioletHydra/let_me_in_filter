<template>
  <div class="tools">
    <a :href="craftTrade(search, league, true)" target="_blank" rel="noopener">Белые базы <TradeMark /></a>
    <a :href="craftTrade(search, league, false)" target="_blank" rel="noopener">Синие от 135% физурона <TradeMark /></a>
    <a :href="source" target="_blank" rel="noopener">Свойства на PoE2DB <ExternalLink :size="16" /></a>
  </div>
</template>

<script setup lang="ts">
import { ExternalLink } from 'lucide-vue-next';
import { computed } from 'vue';
import { craftTrade } from '../../studio/crafting/trade.ts';

import TradeMark from '../shared/TradeMark.vue';

const props = defineProps<{
  base: { base: string, ru: string, kind: string, level: number }
  league: string
  source: string
}>();
// «% increased Physical Damage» на самом оружии.
const search = computed(() => ({ ...props.base, stat: '1509134228', min: 135, finishStat: '', finishMin: 0, whitePrice: '', blood: 0 }));
</script>

<style scoped>
.tools { display:flex; flex-wrap:wrap; gap:16px; margin:14px 0 }
a { display:flex; gap:8px; align-items:center; color:var(--accent); text-decoration:none; font-size:14px }
a:hover { color:white }
</style>
