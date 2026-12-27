<template>
  <section class="top" aria-labelledby="tablet-top-title">
    <h2 id="tablet-top-title">Горячие моды <small>во сколько раз дороже обычной таблички того же типа · лоты на {{ topDate }}</small></h2>
    <component :is="group.fold ? 'details' : 'div'" v-for="group in groups" :key="group.title" class="group">
      <component :is="group.fold ? 'summary' : 'h3'" :class="group.tone"><component :is="group.icon" :size="16" aria-hidden="true" />{{ group.title }} <small>{{ group.range }}</small></component>
      <ol>
        <li v-for="row in group.rows" :key="row.url" :class="{ hero: row === rows[0] }">
          <div class="rate">
            <button type="button" :aria-expanded="shown === row.url" :aria-label="`×${times(row.times)}, примерная цена ${approximate(row).amount} ${approximate(row).unit}`" @click="shown = shown === row.url ? '' : row.url">×{{ times(row.times) }}</button>
            <span class="approximate" :class="{ open: shown === row.url }">≈ <Money :unit="approximate(row).unit" label>{{ approximate(row).amount }}</Money></span>
            <i class="bar" aria-hidden="true"><i :style="{ width: share(row.times) }" /></i>
          </div>
          <span class="art"><img :src="icon(row.item)" :data-peek="names.get(row.item)" alt="" draggable="false"></span>
          <div class="what">
            <b><ModTerm :en="row.item" :ru="names.get(row.item) ?? row.item" /></b>
            <p v-for="mod in row.mods" :key="mod.id">
              <i>{{ isPrefix(mod.stat) ? 'преф' : 'суф' }}</i>
              <strong>{{ mod.roll }}</strong>
              <ModTerm :en="mod.stat" :ru="mod.label" />
            </p>
          </div>
          <div class="actions">
            <span>Скопировать регексп</span>
            <RegexField :value="row.regex.EN" tag="Английский клиент" />
            <RegexField :value="row.regex.RU" tag="Русский клиент" />
            <a :href="row.url" target="_blank" rel="noopener">Трейд<TradeMark /></a>
          </div>
        </li>
      </ol>
    </component>
    <p v-if="rows.length === 0" class="empty">{{ type }}: горячих модов не нашлось.</p>
  </section>
</template>

<script setup lang="ts">
import { Flame, ThumbsUp, Trash2 } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';

import icons from '../../data/extra-icons.json';
import data from '../../data/tablet-mods.json';
import { isPrefix, liked, storedBase, topDate, topRows, wanted } from '../../studio/guides/tablet-top.ts';
import ModTerm from '../shared/ModTerm.vue';
import Money from '../shared/Money.vue';
import RegexField from '../shared/RegexField.vue';
import TradeMark from '../shared/TradeMark.vue';

// An empty type means all tablets.
const { type } = defineProps<{ type: string }>();
const rows = computed(() => topRows.filter(row => type === '' || row.item === type));
const groups = computed(() => [
  { title: 'Все хотят', range: `от ×${wanted}`, icon: Flame, tone: 'hot', fold: false, rows: rows.value.filter(row => row.times >= wanted) },
  { title: 'Хорошо берут', range: `×${liked}–${wanted}`, icon: ThumbsUp, tone: 'good', fold: false, rows: rows.value.filter(row => row.times >= liked && row.times < wanted) },
  { title: 'Мусор', range: `меньше ×${liked}`, icon: Trash2, tone: 'junk', fold: true, rows: rows.value.filter(row => row.times < liked) },
].filter(group => group.rows.length > 0));

// Prices of an ordinary tablet are refreshed when the site is built. The stored ones stand in until they load.
const base = ref(storedBase);
onMounted(async () => {
  try {
    const response = await fetch(import.meta.env.BASE_URL + 'tablet-base.json');
    if (!response.ok) return;

    const fresh = await response.json() as typeof storedBase;
    base.value = { chaos: fresh.chaos, divine: { ...storedBase.divine, ...fresh.divine } };
  } catch {
    // Without the file the stored prices stay.
  }
});

const shown = ref('');
const round = (value: number) => value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
const times = (value: number) => round(value).toLocaleString('ru');

function approximate(row: typeof topRows[number]) {
  const divines = row.times * base.value.divine[row.item];

  return divines >= 1
    ? { unit: 'Divine' as const, amount: round(divines) }
    : { unit: 'Chaos' as const, amount: round(divines * base.value.chaos) };
}

// Multipliers run from 2 to several hundred, so the bar is logarithmic.
const share = (value: number) => Math.max(4, Math.log(value) / Math.log(rows.value[0]?.times ?? value) * 100) + '%';
const names = new Map(data.types.map(entry => [entry.item, entry.name]));
const icon = (item: string) => import.meta.env.BASE_URL + 'item-icons/' + icons[item as keyof typeof icons];
</script>

<style scoped>
.top { margin-bottom: 32px; }
h2 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; margin: 0 0 14px; font-size: 18px; }
small { color: var(--muted); font-size: 12px; font-weight: 400; }
ol { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 96px 56px minmax(0, 1fr) auto; align-items: center; gap: 16px; padding: 12px 18px; border-radius: 20px; background: var(--card); }
.rate { display: grid; justify-items: end; min-width: 0; }
.rate button { padding: 0; border: 0; background: none; color: #ffd18b; font: inherit; font-size: 24px; font-weight: 750; font-variant-numeric: tabular-nums; cursor: pointer; }
.approximate { display: inline-flex; align-items: center; gap: 3px; visibility: hidden; color: var(--muted); font-size: 12px; white-space: nowrap; }
.rate:hover .approximate, .rate button:focus-visible + .approximate, .approximate.open { visibility: visible; }
.group { margin-top: 14px; }
h3, summary { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; font-size: 14px; }
summary { cursor: pointer; }
.hot { color: #ff9d6b; }
.good { color: var(--gain); }
.junk { color: var(--muted); }
.art { display: grid; place-items: center; width: 56px; height: 60px; border-radius: 16px; background: #9d8fff1f; }
img { width: 40px; height: 46px; object-fit: contain; }
.bar { width: 100%; height: 5px; margin: 2px 0; border-radius: 99px; background: var(--panel-raised); }
.bar i { display: block; height: 100%; margin-left: auto; border-radius: 99px; background: var(--accent); }
li.hero { background: var(--hero); }
.hero :is(small, i, strong, .actions, .approximate) { color: #e9e5ff; }
.hero .bar { background: #ffffff2e; }
.hero .bar i { background: white; }
.hero .art { background: #ffffff26; }
.what { display: grid; gap: 2px; min-width: 0; }
.what p { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; margin: 0; }
.what i { width: 30px; font-style: normal; font-size: 11px; color: var(--muted); }
.what strong { color: var(--accent); white-space: nowrap; }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; max-width: 420px; row-gap: 6px; align-items: center; gap: 10px; color: var(--muted); font-size: 11px; font-weight: 700; }
.actions > span { flex-basis: 100%; text-align: right; }
a { display: inline-flex; align-items: center; gap: 4px; color: var(--text); font-size: 13px; text-decoration: none; }
.empty { margin: 0; padding: 16px 20px; border-radius: 20px; background: var(--card); color: var(--muted); }
@container (max-width: 700px) {
  li { grid-template-columns: 76px minmax(0, 1fr); gap: 10px; padding: 12px; }
  li > .art { display: none; }
  .actions { grid-column: 1 / -1; max-width: none; }
}
</style>
