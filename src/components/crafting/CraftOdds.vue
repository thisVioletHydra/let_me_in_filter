<template>
  <details class="odds" @toggle="load">
    <summary>Шансы свойств (приблизительно)</summary>
    <template v-if="data && weights">
      <p class="fields">
        <select v-model="cls" aria-label="Тип предмета"><option v-for="name in classes" :key="name">{{ name }}</option></select>
        <select v-model="baseName" aria-label="База"><option v-for="(entry, index) in bases" :key="index" :value="entry.name">{{ entry.name }}</option></select>
        <label>ур. <input v-model.number="level" type="number" min="1" max="100" aria-label="Уровень предмета"></label>
      </p>
      <p class="note">Шанс свойства при первом ролле на своей стороне (префикс или суффикс). Веса это оценки, игра их не публикует. Источник: <a :href="weights.source" target="_blank" rel="noreferrer">PoE2DB</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noreferrer">{{ weights.license }}</a>.</p>
      <div v-if="list" class="columns">
        <table v-for="side in sides" :key="side.affix">
          <thead><tr><th scope="col">{{ side.title }}</th><th scope="col">Шанс</th></tr></thead>
          <tbody>
            <tr v-for="(row, index) in list.filter(entry => entry.affix === side.affix)" :key="index">
              <td><ModTerm :en="row.text" :ru="row.ru ?? ''" /></td>
              <td>≈{{ (row.share * 100).toFixed(1) }}%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="note">Для этой базы оценок нет.</p>
    </template>
  </details>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { shares } from '../../studio/crafting-sim/weights.ts';
import type { CraftWeights } from '../../studio/crafting-sim/weights.ts';

import ModTerm from '../shared/ModTerm.vue';

// The data is large, so it loads only when the block is opened.
const data = shallowRef<CraftData>();
const weights = shallowRef<CraftWeights>();
async function load(): Promise<void> {
  if (data.value !== undefined)
    return;

  const [sim, estimates] = await Promise.all([import('../../data/craft-sim.json'), import('../../data/craft-weights.json')]);
  data.value = sim.default as unknown as CraftData;
  weights.value = estimates.default;
}

const sides = [{ affix: 'p', title: 'Префиксы' }, { affix: 's', title: 'Суффиксы' }] as const;
const cls = ref('Ring');
const baseName = ref('');
const level = ref(82);
const classes = computed(() => [...new Set(data.value?.bases.map(base => base.cls))]);
const bases = computed(() => data.value?.bases.filter(base => base.cls === cls.value) ?? []);
watch(bases, list => baseName.value = list[0]?.name ?? '');
const list = computed(() => {
  const base = bases.value.find(entry => entry.name === baseName.value);

  return base && data.value && weights.value ? shares(data.value.mods, weights.value, base, level.value) : undefined;
});
</script>

<style scoped>
.odds { margin-top: 12px; }
summary { cursor: pointer; font-size: 14px; }
.fields { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; font-size: 14px; }
select, input { width: auto; border: 1px solid var(--line); background: var(--panel-raised); color: var(--text); padding: 5px 9px; border-radius: 9px; font: inherit; }
.fields input { width: 70px; }
.note { margin: 0 0 8px; color: var(--muted); font-size: 12px; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr)); gap: 16px; align-items: start; }
table { width: 100%; border-collapse: collapse; font-size: 8px; }
th, td { padding: 2px 6px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
th { color: var(--quiet); font-weight: 400; }
td:last-child, th:last-child { text-align: right; white-space: nowrap; }
a { color: inherit; }
</style>
