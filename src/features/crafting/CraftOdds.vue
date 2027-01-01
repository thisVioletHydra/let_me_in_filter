<template>
  <details class="odds" @toggle="load">
    <summary>Шансы свойств (приблизительно)</summary>
    <template v-if="data && weights">
      <p class="fields">
        <select v-model="cls" aria-label="Тип предмета"><option v-for="name in classes" :key="name">{{ name }}</option></select>
        <select v-model="baseName" aria-label="База"><option v-for="(entry, index) in bases" :key="index" :value="entry.name">{{ entry.name }}</option></select>
        <label>ур. <input v-model.number="level" type="number" min="1" max="100" aria-label="Уровень предмета"></label>
      </p>
      <p class="note">Шанс в модели при первом ролле на своей стороне (префикс или суффикс), по указанным весам. {{ label("Неизвестные веса могут менять доли всех свойств; доли условны.", "Unknown weights may change every share; these odds are conditional.") }} GGG реальные веса не публикует. Вес 1 может быть заглушкой для нового свойства — это не измеренный шанс игры. Источник: <a :href="weights.source" target="_blank" rel="noreferrer">PoE2DB</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noreferrer">{{ weights.license }}</a>.</p>
      <p v-if="list" class="note">{{ label("Строка объединяет доступные тиры с весами в модели; слева показан лучший тир, справа шанс всей группы, не только этого тира.", "Each row combines eligible tiers with model weights; the left shows the best tier and the right the chance of the whole group, not that tier alone.") }}</p>
      <div v-if="list" class="columns">
        <table v-for="side in sides" :key="side.affix">
          <thead><tr><th scope="col">{{ side.title }}</th><th scope="col">Шанс</th></tr></thead>
          <tbody>
            <tr v-for="(row, index) in list.filter(entry => entry.affix === side.affix)" :key="index">
              <td><ModTerm :en="row.text" :ru="row.ru ?? ''" /><small v-if="row.tierCount > 1" class="unknown"> · {{ label("Тиров в модели", "Tiers in model") }}: {{ row.tierCount }}</small></td>
              <td>
                <template v-if="row.estimate">
                  ≈{{ formatShare(row.share) }}% <small class="unknown">· ESTIMATE · {{ label("условно", "conditional") }}</small><br>
                  <small>{{ row.tierCount > 1 ? label("Вес группы", "Group weight") : label("Вес", "Weight") }} {{ row.weight }}<template v-if="row.estimate.weight !== row.weight"> ({{ label("из них оценочные", "estimated portion") }} {{ row.estimate.weight }})</template> · <a :href="row.estimate.source" target="_blank" rel="noreferrer">{{ row.estimate.sourceName }}</a> · {{ row.estimate.patch }} · {{ row.estimate.checked }}</small><br>
                  <small>≈{{ formatShare(row.overallShare) }}% {{ label("в модели с обеими свободными сторонами", "in the model with both sides open") }}</small><br>
                  <small v-if="row.estimate.methodology"><a :href="row.estimate.methodology" target="_blank" rel="noreferrer">{{ label("Как оценивали веса", "Weight methodology") }}</a> · {{ label("оценка сообщества", "community estimate") }}</small>
                  <small v-if="row.estimate.corroboration"><a :href="row.estimate.corroboration" target="_blank" rel="noreferrer">{{ label("Сумма сверена с Craft of Exile Beta", "Total cross-checked with Craft of Exile Beta") }}</a></small><br>
                  <small v-if="row.sensitivity">{{ label("Сценарий", "Scenario") }} {{ row.estimate.low }}–{{ row.estimate.high }}: {{ formatShare(row.sensitivity[0]) }}–{{ formatShare(row.sensitivity[1]) }}% {{ label("(не доверительный интервал)", "(not a confidence interval)") }}</small>
                </template>
                <span v-else-if="row.placeholder" class="unknown" title="Вес 1 может быть заглушкой; реальный шанс неизвестен">{{ label("Неизвестно · вес 1", "Unknown · weight 1") }}</span>
                <template v-else>≈{{ formatShare(row.share) }}% <small v-if="row.conditional" class="unknown">· {{ label("условно", "conditional") }}</small></template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="note">Для этой базы оценок нет.</p>
    </template>
  </details>
</template>

<script setup lang="ts">
import type { CraftData, CraftWeights } from './sim/index.ts';

import { computed, ref, shallowRef, watch } from 'vue';
import { label } from './audit-labels.ts';
import { shares } from './sim/index.ts';

import ModTerm from '#shared/components/ModTerm.vue';

// The data is large, so it loads only when the block is opened.
const data = shallowRef<CraftData>();
const weights = shallowRef<CraftWeights>();
async function load(): Promise<void> {
  if (data.value !== undefined)
    return;

  const { craftData, craftWeights } = await import('./sim/index.ts');
  data.value = craftData;
  weights.value = craftWeights;
}

const formatShare = (share: number) => (share * 100).toPrecision(3);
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
small.unknown { color: var(--muted); }
td:last-child, th:last-child { text-align: right; overflow-wrap: anywhere; }
a { color: inherit; }
</style>
