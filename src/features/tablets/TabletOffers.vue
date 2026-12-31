<template>
  <section class="offers">
    <div class="controls">
      <div class="options">
        <div class="segment" role="group" aria-label="Число свойств">
          <button v-for="(label, n) in counts" :key="label" :aria-pressed="count === n" @click="count = n">{{ label }}</button>
        </div>
        <button class="round" :title="'Цена ' + (descending ? '↓' : '↑')" aria-label="Порядок по цене" @click="descending = !descending">
          <component :is="descending ? ArrowDownWideNarrow : ArrowUpNarrowWide" :size="18" />
        </button>
      </div>
    </div>
    <div class="cards">
      <article v-for="row in visible" :key="row.url">
        <header>
          <img :src="icon(row.item)" :data-peek="names.get(row.item)" alt="" draggable="false">
          <div class="price"><strong>{{ displayPrice(row.median) }}</strong><small>от {{ displayPrice(row.floor) }}</small></div>
        </header>
        <h3><ModTerm :en="row.item" :ru="names.get(row.item) ?? row.item" /></h3>
        <i class="bar" aria-hidden="true"><i :style="{ width: share(row.divines) }" /></i>
        <ul>
          <li v-for="mod in row.mods" :key="mod.id">
            <component :is="statIcon(mod.stat)" :size="18" aria-hidden="true" />
            <b>{{ mod.roll }}</b>
            <span><ModTerm :en="mod.stat" :ru="mod.label" /></span>
          </li>
        </ul>
        <footer>
          <RegexField :value="stashQuery(row)" tag="Скопировать регексп" />
          <a :href="row.url" target="_blank" rel="noopener">Трейд<TradeMark /></a>
        </footer>
      </article>
    </div>
    <p v-if="visible.length === 0">Нет такого замера. <button class="round" @click="count = 0">Показать все</button></p>
    <details>
      <summary><Info :size="15" /> {{ snapshot.date }} · {{ snapshot.league }}</summary>
      <p>Подборка охватывает {{ offers.length }} проверенных запросов. Диапазон означает любой результат в этих пределах. Одно число — конкретное значение. Дополнительные свойства и остаток применений могут влиять на цену.</p>
      <p>Instant Buyout. Цена за штуку — медиана пяти первых объявлений. Поиск в тайнике требует все указанные свойства.</p>
      <p>Для сортировки использован курс poe.ninja за {{ snapshot.date }}. 1 Div ≈ {{ snapshot.rates.chaos }} Chaos ≈ {{ snapshot.rates.exalted }} Ex. Цены объявлений могут отличаться от цен продажи.</p>
    </details>
  </section>
</template>

<script setup lang="ts">
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Info } from 'lucide-vue-next';
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useTabletPreferences } from './tablet-preferences.ts';
import { displayPrice, offers, stashQuery } from './tablet-offers.ts';
import { statIcon } from './stat-icon.ts';

import icons from '#shared/data/extra-icons.json';
import data from './data/tablet-mods.json';
import snapshot from './data/tablet-offers.json';
import ModTerm from '#shared/components/ModTerm.vue';
import RegexField from '#shared/components/RegexField.vue';
import TradeMark from '#shared/components/TradeMark.vue';

const names = new Map(data.types.map(type => [type.item, type.name]));
const counts = ['Все', '1 мод', '2 мода'];
const { count, descending } = storeToRefs(useTabletPreferences());
const { item } = defineProps<{ item: string }>();
const visible = computed(() => {
  const rows = offers.filter(row => (count.value === 0 || row.mods.length === count.value)
    && (item === '' || item === row.item));

  return descending.value ? rows : rows.reverse();
});

// The bar shows the price against the most expensive measured set.
const top = Math.max(...offers.map(row => row.divines));
const share = (divines: number) => Math.max(3, divines / top * 100) + '%';

function icon(type: string) {
  return import.meta.env.BASE_URL + 'item-icons/' + icons[type as keyof typeof icons];
}
</script>

<style scoped>
.controls { display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end; gap:16px; margin-bottom:20px }
.options,.segment { display:flex; flex-wrap:wrap; align-items:center; gap:8px }
button { font:inherit; color:inherit; background:var(--card); border:0; border-radius:999px; cursor:pointer }
button:hover { background:var(--card-hover) }
button[aria-pressed=true] { background:var(--accent); color:var(--canvas) }
.segment { gap:2px; padding:4px; border-radius:999px; background:var(--card) }
.segment button { padding:6px 14px; background:none }
.segment button[aria-pressed=true] { background:var(--accent) }
.round { display:inline-grid; place-items:center; min-width:40px; height:40px; padding:0 10px }
.cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr)); gap:20px }
article { min-width:0; display:flex; flex-direction:column; gap:14px; padding:22px; border-radius:26px; background:var(--card) }
header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px }
header img { width:54px; height:54px; object-fit:contain }
.price { display:grid; justify-items:end }
strong { color:#ffd18b; font-size:28px; line-height:1.2; letter-spacing:-.5px; white-space:nowrap }
h3 { margin:0; font-size:15px }
.bar { display:block; height:6px; border-radius:99px; background:#ffffff0f }
.bar i { display:block; height:100%; border-radius:99px; background:linear-gradient(90deg,#8a6a3a,#ffd18b) }
ul { display:grid; gap:10px; margin:0; padding:0; list-style:none }
li { display:grid; grid-template-columns:auto auto minmax(0,1fr); align-items:center; gap:10px }
li svg { color:var(--accent) }
li b { font-size:16px; white-space:nowrap }
li span,p,small { color:var(--muted); font-size:12.5px; line-height:1.35 }
footer { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:auto; padding-top:4px }
a { color:var(--text); text-decoration:none; font-weight:600 }
a:hover { text-decoration:underline }
details { margin-top:28px; color:var(--muted) }
summary { display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:12.5px }
@container (max-width:520px) { article { padding:16px } strong { font-size:22px } }
</style>
