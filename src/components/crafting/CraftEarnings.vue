<template>
  <details class="earnings" :open="open">
    <summary>Что выгоднее крафтить <ChevronDown /></summary>
    <div class="only" role="group" aria-label="Что подсвечивать в фильтре">
      <span>В фильтре:</span>
      <button v-for="set in sets" :key="set.label" :aria-pressed="same(set.bases)" @click="save(set.bases)">{{ set.label }}</button>
    </div>
    <table>
      <thead>
        <tr><th>Фильтр</th><th>Синяя база</th><th>Вложить</th><th>Продать от</th><th>За попытку</th></tr>
      </thead>
      <tbody>
        <tr v-for="row in earnings" :key="row.base" :class="{ current: row.base === current }">
          <td>
            <input v-if="filterBases.includes(row.base)" type="checkbox" :checked="selected.includes(row.base)"
              :aria-label="'Подсвечивать в фильтре ' + row.base" @change="toggle(row.base)">
          </td>
          <td><button class="name" :title="row.ru" @click="emit('choose', row.base)"><img draggable="false" alt="" :src="art(row.base)">{{ row.base }}</button></td>
          <td>{{ snapshot ? div(row.cost) : '—' }}</td>
          <td>{{ snapshot ? div(row.sale) : '—' }}<small v-if="snapshot" :class="{ thin: row.lots < 10 }">лотов {{ row.lots }}</small></td>
          <td v-if="snapshot" :class="row.net > 0 ? 'gain' : 'loss'">{{ row.net > 0 ? '+' : '' }}{{ div(row.net) }}</td>
          <td v-else>—</td>
        </tr>
      </tbody>
    </table>
    <p>Расчёт по самым дешёвым объявлениям на {{ craftPriced }}, это не продажи. Где лотов меньше 10, цене веры мало. Шансы исходов приняты равными.</p>
    <p>Галочки действуют на «Скачать .filter». Онлайн-фильтр общий и их не учитывает.</p>
  </details>
</template>

<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next';
import { computed } from 'vue';
import { craftPriced } from '../../data/price-dates.ts';
import { earnings } from '../../studio/crafting/earnings.ts';
import { div } from '../../studio/crafting/materials.ts';
import { filterBases, saveCraftBases, skippedCraftBases } from '../../studio/rules/craft-bases.ts';

defineProps<{ current: string, snapshot: boolean, open: boolean }>();
const emit = defineEmits<{ choose: [name: string] }>();

const selected = computed(() => filterBases.filter(base => !skippedCraftBases.value.includes(base)));
const only = (...words: string[]) => filterBases.filter(base => words.some(word => base.endsWith(word)));
const sets = [
  { label: 'Все', bases: filterBases },
  { label: 'Только жезлы', bases: only('Wand') },
  { label: 'Только кинжалы', bases: only('Knife', 'Piercer') },
  { label: 'Только обувь', bases: only('Sabatons') },
  { label: 'Ничего', bases: [] },
];

function same(bases: string[]): boolean {
  return bases.length === selected.value.length && bases.every(base => selected.value.includes(base));
}

function save(bases: string[]): void {
  saveCraftBases(bases);
}

function toggle(name: string): void {
  save(selected.value.includes(name) ? selected.value.filter(base => base !== name) : [...selected.value, name]);
}

function art(base: string) {
  return import.meta.env.BASE_URL + 'magic-bases/' + base.replaceAll(' ', '_') + '.webp';
}
</script>

<style scoped>
.earnings { margin:14px 0 22px }
summary { cursor:pointer; display:flex; align-items:center; gap:8px; width:fit-content; font-weight:600; font-size:18px; color:#eff4ff }
svg { width:17px; height:17px }
.only { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:12px 0; font-size:13px; color:#adbed5 }
button { font:inherit; font-size:14px; cursor:pointer; color:#dceaff; border:1px solid #374760; background:#1b293d; padding:6px 11px; border-radius:10px }
button:hover,button[aria-pressed=true] { background:#31435e; border-color:#83bdfc }
table { width:100%; border-collapse:collapse; font-size:14px }
th { text-align:left; font-weight:400; font-size:12px; color:#9bb0cb; padding:4px 6px }
td { padding:4px 6px; border-top:1px solid #2a3950; white-space:nowrap }
tr.current td { background:#1d2b40 }
.name { display:flex; align-items:center; gap:8px; border-color:transparent; background:transparent; text-align:left; white-space:normal; padding:4px 6px }
img { width:28px; height:32px; object-fit:contain; flex:none }
input { width:17px; height:17px; cursor:pointer }
small { margin-left:8px; font-size:12px; color:#8fa3bf }
.thin { color:#ffb27a }
.gain { color:#76efbf; font-weight:600 }
.loss { color:#ff9689 }
p { font-size:13px; color:#adbed5; margin:8px 0 0 }
@container(max-width:620px) {
  table { font-size:13px }
  th,td { padding:4px 3px }
  img { display:none }
  small { display:block; margin:0 }
}
</style>
