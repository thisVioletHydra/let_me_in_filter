<template>
  <section class="uniques">
    <header>
      <button class="back" @click="emit('back')">← Каталог</button>
      <div class="title"><h1>Уникальные</h1><span aria-live="polite">{{ results.length }} из {{ items.length }}</span></div>
      <small>{{ league }} · <a href="https://poe.ninja/poe2/economy" target="_blank" rel="noopener">poe.ninja ↗</a> · {{ updated }}</small>
      <label class="search-box">
        <Search :size="18" />
        <input ref="search" v-model="query" type="search" placeholder="Название, база или свойство на английском" aria-label="Поиск уникальных предметов" @keydown="navigate">
        <kbd>/</kbd>
      </label>
      <div class="options">
        <select v-model="category" aria-label="Тип уникального предмета">
          <option value="">Все типы</option>
          <option v-for="name in categories" :key="name">{{ name }}</option>
        </select>
        <button v-for="mode in modes" :key="mode" :aria-pressed="sortMode === mode" @click="sortMode = mode">{{ mode }}</button>
        <label><input v-model="liquid" type="checkbox"> От 10 объявлений</label>
      </div>
    </header>
    <div ref="list" class="ranking">
      <div class="columns"><span>Предмет</span><span>Динамика</span><span>Изменение</span><span>Цена</span><span>Объявл.</span></div>
      <button v-for="item in results" :key="item.id" class="entry" :aria-pressed="current === item" @click="choose(item)">
        <span class="identity">
          <img :src="item.icon" loading="lazy" alt="" referrerpolicy="no-referrer">
          <span><b>{{ item.name }}</b><small>{{ item.base }} {{ item.variant }}</small></span>
        </span>
        <span class="chart" aria-hidden="true">
          <i v-for="(point, index) in item.bars" :key="index" :style="{ height: point + '%' }"></i>
        </span>
        <strong :class="direction(item.change)">{{ percent(item.change) }}</strong>
        <CatalogPrice :divines="item.price" :rates="rates" />
        <span>{{ item.listings }}</span>
      </button>
      <p v-if="!results.length" class="empty">Совпадений нет. <button @click="reset">Сбросить фильтры</button></p>
    </div>
    <aside v-if="current" :key="current.id" :class="{ opened }">
      <button class="back" @click="opened = false">← К списку</button>
      <small>{{ current.category }} · {{ current.base }}</small>
      <img :src="current.icon" alt="" referrerpolicy="no-referrer">
      <h2>{{ current.name }}</h2>
      <p v-if="current.variant">{{ current.variant }}</p>
      <div class="price"><CatalogPrice :divines="current.price" :rates="rates" /> <strong :class="direction(current.change)">{{ percent(current.change) }}</strong></div>
      <small>Объявлений · {{ current.listings }}</small>
      <div class="history">
        <div v-for="(point, index) in current.samples" :key="index">
          <small>{{ percent(point) }}</small>
          <i :style="{ height: current.bars[index] + '%' }"></i>
        </div>
      </div>
      <small>Изменение цены от первой доступной точки</small>
      <p v-for="(mod, index) in current.mods" :key="index" class="mod">{{ mod }}</p>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { Search } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { fetchedAt, items, league } from '../data/uniques.json';

import CatalogPrice from './CatalogPrice.vue';

defineProps<{ rates: ExchangeRates | undefined }>();
const emit = defineEmits<{ back: [] }>();
const updated = new Date(fetchedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
const categories = [...new Set(items.map((item) => item.category))];
const modes = ['Рост', 'Падение', 'Дорогие', 'Объявления'] as const;
const sortMode = ref<typeof modes[number]>('Рост');
const query = ref('');
const category = ref('');
const liquid = ref(true);
const opened = ref(false);
const selected = ref(-1);
const search = useTemplateRef<HTMLInputElement>('search');
const list = useTemplateRef<HTMLElement>('list');

function bars(samples: (number | null)[]): number[] {
  const values = samples.filter((point) => point !== null);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;

  return samples.map((point) => point === null ? 0 : 10 + 85 * (point - min) / range);
}

const catalog = items.map((item, id) => ({
  ...item,
  id,
  bars: bars(item.samples),
  text: [item.name, item.base, item.variant, ...item.mods].join(' ').toLowerCase(),
}));
type Unique = typeof catalog[number];

function score(item: Unique): number {
  if (sortMode.value === 'Дорогие')
    return item.price;

  if (sortMode.value === 'Объявления')
    return item.listings;

  if (item.change === null)
    return -Infinity;

  return sortMode.value === 'Рост' ? item.change : -item.change;
}

const results = computed(() => {
  const terms = query.value.toLowerCase().trim().split(/\s+/u);

  return catalog.filter((item) => {
    if (liquid.value && item.listings < 10)
      return false;

    if (category.value && item.category !== category.value)
      return false;

    return terms.every((term) => item.text.includes(term));
  }).sort((a, b) => score(b) - score(a) || b.listings - a.listings);
});
const current = computed(() => results.value.find((item) => item.id === selected.value) ?? results.value[0]);

watch(results, () => {
  selected.value = -1;
  opened.value = false;
  list.value?.scrollTo(0, 0);
});

function direction(value: number | null): string {
  if (value === null || value === 0)
    return '';

  return value > 0 ? 'up' : 'down';
}

function percent(value: number | null): string {
  if (value === null)
    return '—';

  return (value > 0 ? '+' : '') + Number(value.toFixed(1)) + '%';
}

function reset(): void {
  query.value = '';
  category.value = '';
  liquid.value = false;
}

function choose(item: Unique): void {
  selected.value = item.id;
  opened.value = true;
}

function navigate(event: KeyboardEvent): void {
  if (event.isComposing)
    return;

  if (event.key === 'Enter' && current.value)
    choose(current.value);

  if (event.key === 'Escape')
    opened.value = false;

  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    return;

  event.preventDefault();
  const rows = results.value;
  if (rows.length === 0)
    return;

  const index = rows.indexOf(current.value);
  const step = event.key === 'ArrowDown' ? 1 : -1;
  selected.value = rows[(index + step + rows.length) % rows.length].id;
  void nextTick(() => list.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }));
}

defineExpose({ focus: () => {
  opened.value = false;
  void nextTick(() => search.value?.select());
} });
</script>

<style scoped>
.uniques {
  grid-area: 2 / 2;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(320px, 28vw, 480px);
  grid-template-rows: auto minmax(0, 1fr);
  background: var(--well);
  min-height: 0;
  color: var(--text);
  font-size: 13px;
}
header { padding: 22px 24px 12px; }
.title, .options, .search-box, .identity, .price, label { display: flex; align-items: center; gap: 10px; }
h1 { font-size: 23px; }
small, .title span, kbd, .columns { color: var(--muted); font-size: 12px; }
a { color: var(--accent); }
.search-box { margin: 16px 0 12px; background: #2b3850; border: 1px solid #42516b; border-radius: 12px; padding: 0 14px; }
.search-box:focus-within { border-color: var(--accent); }
.search-box input { width: 100%; height: 44px; background: transparent; outline: none; color: white; border: none; }
input::placeholder { color: var(--muted); }
button, select { background: #29374e; border: none; border-radius: 8px; padding: 8px 11px; color: inherit; }
select { inline-size: auto; width: auto; }
.options { flex-wrap: wrap; gap: 6px; }
.options label { gap: 5px; color: var(--muted); margin-left: auto; }
.options input { width: 15px; accent-color: var(--accent-solid); }
.options button[aria-pressed=true] { background: var(--accent-solid); }
.ranking { overflow: auto; padding: 0 22px 18px; }
.columns, .entry { display: grid; grid-template-columns: minmax(0,1fr) 76px 88px 78px 62px; align-items: center; text-align: right; gap: 10px; padding: 10px 12px; }
.columns { position: sticky; top: 0; background: var(--well); z-index: 1; }
.columns span:first-child, .identity { text-align: left; }
.entry { width: 100%; background: var(--panel); margin-bottom: 5px; border: 1px solid transparent; font-variant-numeric: tabular-nums; scroll-margin-top: 40px; }
.entry:hover, .entry[aria-pressed=true] { background: #303d55; border-color: #8897bb; }
.identity img { width: 40px; height: 46px; object-fit: contain; }
.identity small { display: block; margin-top: 3px; }
.identity { overflow-wrap: anywhere; }
.up { color: #64e1b3; }
.down { color: #ff9696; }
.chart, .history, .history div { display: flex; align-items: flex-end; gap: 3px; height: 30px; }
i { display: block; width: 100%; background: #98a9ee; border-radius: 3px 3px 0 0; }
aside { grid-area: 1 / 2 / 3; background: var(--panel); padding: 24px; overflow: auto; }
aside img { display: block; height: 132px; width: 100%; object-fit: contain; margin: 20px 0; }
h2 { color: #ffc792; font-size: 22px; }
.price { margin: 14px 0 5px; font-size: 18px; font-weight: 700; }
.history { height: 100px; margin: 25px 0 6px; gap: 6px; }
.history div { height: 100%; flex: 1; flex-direction: column; justify-content: end; align-items: center; min-width: 0; }
.history small { font-size: 10px; }
.mod { color: #d1dbff; line-height: 1.55; margin-top: 12px; }
.back { display: none; }
@media (max-width: 1280px) {
  .chart, .columns span:nth-child(2) { display: none; }
  .columns, .entry { grid-template-columns: minmax(0,1fr) 82px 78px 55px; }
}
@media (max-width: 1050px) {
  .uniques { grid-template-columns: minmax(0,1fr); position: relative; }
  aside { display: none; }
  aside.opened { display: block; position: absolute; inset: 0; grid-area: auto; z-index: 2; }
  .back { display: inline-flex; margin-bottom: 12px; }
}
@media (max-width: 800px) {
  .uniques { grid-area: 2 / 1; }
  header, .ranking, aside { padding: 12px; }
  .options { flex-wrap: nowrap; overflow: auto; }
  .options > * { flex-shrink: 0; }
  .entry > span:last-child, .columns span:last-child, kbd { display: none; }
  .columns, .entry { grid-template-columns: minmax(0,1fr) 72px 76px; gap: 4px; padding: 8px 5px; }
  .identity img { width: 28px; }
}
</style>
