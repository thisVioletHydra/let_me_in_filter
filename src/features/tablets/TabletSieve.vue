<template>
  <section v-if="rank" class="sieve">
    <p>{{ rank.priced }}</p>
    <ul>
      <li v-for="mod in rank.mods" :key="mod.en">
        <b :class="'tier-' + mod.tier.charAt(0)">{{ mod.tier }}</b>
        <ModTerm :en="statName(mod.en)" :ru="mod.ru" />
      </li>
    </ul>
    <a :href="guide.url" target="_blank" rel="noopener">Таблица «крафт табличек» ↗</a>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from './data/tablet-mods.json';
import ModTerm from '../../shared/components/ModTerm.vue';
import { statName } from './stat-name.ts';

// An empty type means all tablets: the sheet ranks each type separately.
const { type } = defineProps<{ type: string }>();
const { guide } = data;
const rank = computed(() => guide.ranks.find(entry => entry.type === type));
</script>

<style scoped>
.sieve { margin-top: 28px; padding: 22px; border-radius: 26px; background: var(--card); }
p { margin: 0; font-size: 12.5px; color: var(--muted); }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 8px 20px; margin: 18px 0 12px; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; font-size: 13px; }
b { flex: none; width: 32px; line-height: 28px; border-radius: 9px; text-align: center; font-size: 12px; background: var(--panel-raised); }
b.tier-S { background: #6b5326; color: #ffe2a3; }
b.tier-A { background: #5d3c2b; color: #ffc8a0; }
a { color: var(--accent); font-size: 13px; }
</style>
