<template>
  <section class="offers">
    <div class="controls">
      <div role="group" aria-label="Число свойств">
        <button v-for="(label, n) in counts" :key="label" :aria-pressed="count === n" @click="count = n">{{ label }}</button>
      </div>
      <select v-model="item" aria-label="Тип таблички">
        <option value="">Все таблички</option>
        <option v-for="type in data.types" :key="type.item" :value="type.item">{{ type.name }}</option>
      </select>
      <button class="sort" @click="descending = !descending">Цена {{ descending ? '↓' : '↑' }}</button>
    </div>
    <p>Instant Buyout · {{ snapshot.league }} · {{ snapshot.date }}. Цена за одну табличку — медиана пяти первых объявлений. Поиск в тайнике требует все указанные свойства.</p>
    <article v-for="row in visible" :key="row.url">
      <div class="identity">
        <img :src="icon(row.item)" :data-peek="names.get(row.item)" alt="" draggable="false">
        <div>
          <h3><ItemText :text="'[[' + names.get(row.item) + ']]'" /></h3>
          <small>{{ row.item }}</small>
        </div>
      </div>
      <div class="mods">
        <div v-for="mod in row.mods" :key="mod.id"><span>{{ mod.label }}</span><b>{{ mod.roll }}</b></div>
        <RegexField :value="stashQuery(row, language)" />
      </div>
      <div class="price">
        <strong>{{ displayPrice(row.median) }}</strong>
        <small v-if="row.median.currency !== 'divine'">≈ {{ row.divines.toLocaleString('ru', { maximumFractionDigits: 2 }) }} Div</small>
        <small>от {{ displayPrice(row.floor) }}</small>
        <a :href="row.url" target="_blank" rel="noopener">Трейд<TradeMark /></a>
      </div>
    </article>
    <p v-if="visible.length === 0">Для этого типа нет замера с выбранным числом свойств. <button @click="count = 0">Показать все замеры</button></p>
    <details>
      <summary>Как сравниваются цены</summary>
      <p>Подборка охватывает {{ offers.length }} проверенных запросов. Диапазон означает любой результат в этих пределах. Одно число — конкретное значение. Дополнительные свойства и остаток применений могут влиять на цену.</p>
      <p>Для сортировки использован курс poe.ninja за {{ snapshot.date }}. 1 Div ≈ {{ snapshot.rates.chaos }} Chaos ≈ {{ snapshot.rates.exalted }} Ex. Цены объявлений могут отличаться от цен продажи.</p>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { displayPrice, offers, stashQuery } from '../../studio/guides/tablet-offers.ts';

import icons from '../../data/extra-icons.json';
import data from '../../data/tablet-mods.json';
import snapshot from '../../data/tablet-offers.json';
import ItemText from '../shared/ItemText.vue';
import RegexField from '../shared/RegexField.vue';
import TradeMark from '../shared/TradeMark.vue';

defineProps<{ language: 'EN' | 'RU' }>();
const names = new Map(data.types.map(type => [type.item, type.name]));
const counts = ['Все', '1 мод', '2 мода'];
const count = ref(0);
const descending = ref(true);
const item = ref('');
const visible = computed(() => {
  const rows = offers.filter(row => (count.value === 0 || row.mods.length === count.value)
    && (item.value === '' || item.value === row.item));

  return descending.value ? rows : rows.reverse();
});

function icon(type: string) {
  return import.meta.env.BASE_URL + 'item-icons/' + icons[type as keyof typeof icons];
}
</script>

<style scoped>
.offers { margin-top:16px }
.controls,.controls > div,.identity { display:flex; align-items:center; gap:10px }
.controls,.controls > div { flex-wrap:wrap }
button,select { font:inherit; color:inherit; background:#1c283d; border:1px solid #3a4861; padding:7px 14px; border-radius:20px; cursor:pointer; max-width:100% }
button[aria-pressed=true] { background:#354769; border-color:#8ab4f8 }
button:hover,select:hover { border-color:#8ab4f8 }
select { width:auto }
.sort { margin-left:auto }
.offers > p { margin:12px 0 }
p,small { color:#a8b8d3; font-size:13px }
article { margin:10px 0; display:grid; grid-template-columns:minmax(200px,1fr) minmax(295px,1.6fr) 125px; align-items:center; gap:24px; background:#1c263b; border-radius:16px; padding:18px 22px }
img { width:52px; height:56px; object-fit:contain }
h3 { font-size:15px; margin:0 }
h3 :deep(.item-ref) { padding:0; margin:0; color:inherit; background:none; border:none; font-weight:600; text-align:left; white-space:normal }
h3 :deep(.item-ref img) { display:none }
.mods { min-width:0 }
.mods > div:not(.regex-field) { display:flex; gap:8px; justify-content:space-between; align-items:baseline }
b { color:#abd2ff; white-space:nowrap }
.regex-field { margin-top:9px }
.price { text-align:right; display:grid; gap:2px }
strong { color:#ffd18b; font-size:20px; white-space:nowrap }
a,summary { color:#a2cbff; cursor:pointer; text-decoration:none }
a:hover { text-decoration:underline }
details { margin-top:16px }
@container(max-width:840px) {
  article { grid-template-columns:minmax(0,1fr) auto; gap:14px; padding:14px }
  .mods { grid-row:2; grid-column:1/-1 }
  .identity { min-width:0 }
  img { width:34px; height:42px }
  h3 { overflow-wrap:anywhere }
  strong { font-size:16px }
}
@container(max-width:480px) {
  .controls > div { width:100% }
  .controls { gap:8px }
  select { max-width:65% }
  .identity { gap:6px }
  .identity small { display:none }
}
</style>
