<template>
  <section class="sieve">
    <template v-if="rank">
      <div v-if="rank.regex.RU" class="queries">
        <span>RU</span><RegexField :value="rank.regex.RU" />
        <span>EN</span><RegexField :value="rank.regex.EN" />
      </div>
      <p>{{ rank.priced }}</p>
      <ul>
        <li v-for="mod in rank.mods" :key="mod.en">
          <b :class="'tier-' + mod.tier.charAt(0)">{{ mod.tier }}</b>
          <ModTerm :en="statName(mod.en)" :ru="mod.ru" />
        </li>
      </ul>
      <a :href="guide.url" target="_blank" rel="noopener">Таблица «крафт табличек» ↗</a>
    </template>
    <div v-else class="queries">
      <span>RU</span><RegexField :value="universalTabletQuery('RU')" />
      <span>EN</span><RegexField :value="universalTabletQuery('EN')" />
    </div>
    <template v-if="!rank">
      <p class="extra">И отдельно: случайное свойство дорогое на Irradiated, Abyss, Delirium и вместе с руническим на Expedition.</p>
      <div class="queries">
        <span>RU</span><RegexField :value="randomTabletQuery.RU" />
        <span>EN</span><RegexField :value="randomTabletQuery.EN" />
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from '../../data/tablet-mods.json';
import { randomTabletQuery, universalTabletQuery } from '../../studio/guides/tablet-offers.ts';
import ModTerm from '../shared/ModTerm.vue';
import RegexField from '../shared/RegexField.vue';
import { statName } from './stat-name.ts';

// An empty type means all tablets: the one query over every measured set.
const { type } = defineProps<{ type: string }>();
const { guide } = data;
const rank = computed(() => guide.ranks.find(entry => entry.type === type));
</script>

<style scoped>
.sieve { margin-bottom: 40px; padding: 22px; border-radius: 26px; background: var(--card); }
.queries { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px; font-weight: 700; color: var(--muted); }
.queries :deep(.regex-field) { padding-block: 7px; }
.queries :deep(code) { font-size: 15px; }
.queries + p { margin-top: 14px; }
.extra { margin: 14px 0 10px; }
p { margin: 0; font-size: 12.5px; color: var(--muted); }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 8px 20px; margin: 18px 0 12px; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; font-size: 13px; }
b { flex: none; width: 32px; line-height: 28px; border-radius: 9px; text-align: center; font-size: 12px; background: #2a3450; }
b.tier-S { background: #6b5326; color: #ffe2a3; }
b.tier-A { background: #5d3c2b; color: #ffc8a0; }
a { color: var(--accent); font-size: 13px; }
</style>
