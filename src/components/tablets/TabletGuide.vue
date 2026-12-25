<template>
  <section class="guide">
    <h2>Фарм табличек</h2>
    <div class="farm">
      <ol>
        <li v-for="(step, index) in guide.farm.steps" :key="step">
          <component :is="stepIcons[index] ?? MapIcon" :size="26" aria-hidden="true" />
          <p><ItemText :text="step" /></p>
        </li>
      </ol>
      <MasterCard :master="guide.farm.master" />
    </div>
    <SwitchGrid title="Атлас: что переключить" tree="atlas" :picks="guide.farm.switches" picked-only />

    <h2>Что оставлять</h2>
    <div class="tabs" role="group" aria-label="Тип таблички">
      <button v-for="(item, index) in guide.ranks" :key="item.type" :aria-pressed="selected === index" @click="selected = index">{{ item.type.replace(' Tablet', '') }}</button>
    </div>
    <div v-if="current" class="regex">
      <span>RU</span><RegexField :value="current.regex.RU" />
      <span>EN</span><RegexField :value="current.regex.EN" />
    </div>
    <ul class="tiers">
      <li v-for="mod in current?.mods" :key="mod.en">
        <b :class="'tier-' + mod.tier.charAt(0)">{{ mod.tier }}</b>
        <ModTerm :en="mod.en" :ru="mod.ru" />
      </li>
    </ul>
    <a :href="guide.url" target="_blank" rel="noopener">Таблица «крафт табличек» ↗</a>
  </section>
</template>

<script setup lang="ts">
import { Layers, Map as MapIcon, Mountain } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import data from '../../data/tablet-mods.json';
import MasterCard from '../farm/MasterCard.vue';
import SwitchGrid from '../farm/SwitchGrid.vue';
import ItemText from '../shared/ItemText.vue';
import ModTerm from '../shared/ModTerm.vue';
import RegexField from '../shared/RegexField.vue';

const { guide } = data;
const stepIcons = [Mountain, MapIcon, Layers];
const selected = ref(0);
const current = computed(() => guide.ranks[selected.value]);
</script>

<style scoped>
h2 { margin: 40px 0 14px; font-size: 17px; }
h2:first-child { margin-top: 0; }
.farm { display: flex; flex-wrap: wrap; align-items: stretch; gap: 20px; margin-bottom: 20px; }
.farm ol { flex: 1 1 520px; display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; margin: 0; padding: 0; list-style: none; }
.farm li { padding: 22px; border-radius: 26px; background: var(--card); }
.farm li svg { color: var(--accent); }
.farm p { margin: 14px 0 0; font-size: 13px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tabs button { cursor: pointer; font: inherit; color: inherit; background: var(--card); border: 0; border-radius: 999px; padding: 7px 16px; }
.tabs button[aria-pressed=true] { background: var(--accent); color: var(--canvas); }
.regex { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 8px; margin: 14px 0; color: var(--muted); }
.tiers { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 10px; margin: 0 0 14px; padding: 0; list-style: none; }
.tiers li { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: var(--card); font-size: 13px; }
.tiers b { flex: none; width: 32px; height: 32px; line-height: 32px; border-radius: 10px; text-align: center; font-size: 12px; background: #2a3450; }
.tiers b.tier-S { background: #6b5326; color: #ffe2a3; }
.tiers b.tier-A { background: #5d3c2b; color: #ffc8a0; }
a { color: var(--accent); font-size: 13px; }
</style>
