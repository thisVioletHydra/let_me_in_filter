<template>
  <section class="top" aria-labelledby="tablet-top-title">
    <h2 id="tablet-top-title">Не выкидывать <small>целые, 10 применений · самый дешёвый лот на {{ topDate }}</small></h2>
    <ol v-if="rows.length > 0">
      <li v-for="(row, index) in rows" :key="row.url" :class="{ hero: index === 0 }">
        <div class="price">
          <Money :unit="row.price.currency === 'divine' ? 'Divine' : 'Chaos'" label>{{ row.price.amount }}</Money>
          <i class="bar" aria-hidden="true"><i :style="{ width: share(row.chaos) }" /></i>
          <small v-if="row.count">лотов {{ row.count.toLocaleString('ru') }}</small>
        </div>
        <span class="art"><img :src="icon(row.item)" :data-peek="names.get(row.item)" alt="" draggable="false"></span>
        <div class="what">
          <b><ModTerm :en="row.item" :ru="names.get(row.item) ?? row.item" /></b>
          <p v-for="mod in row.mods" :key="mod.id">
            <i>{{ isPrefix(mod.stat) ? 'преф' : 'суф' }}</i>
            <strong>{{ mod.roll }}</strong>
            <ModTerm :en="mod.stat" :ru="mod.label" />
          </p>
          <small v-if="row.low">{{ row.low }}</small>
        </div>
        <div class="actions">
          <span>Скопировать регексп</span>
          <RegexField :value="row.regex.EN" tag="Английский клиент" />
          <RegexField :value="row.regex.RU" tag="Русский клиент" />
          <a :href="row.url" target="_blank" rel="noopener">Трейд<TradeMark /></a>
        </div>
      </li>
    </ol>
    <p v-else class="empty">{{ type }}: целых дороже 10 Chaos не нашлось.</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import icons from '../../data/extra-icons.json';
import data from '../../data/tablet-mods.json';
import { isPrefix, topDate, topRows } from '../../studio/guides/tablet-top.ts';
import ModTerm from '../shared/ModTerm.vue';
import Money from '../shared/Money.vue';
import RegexField from '../shared/RegexField.vue';
import TradeMark from '../shared/TradeMark.vue';

// An empty type means all tablets.
const { type } = defineProps<{ type: string }>();
const rows = computed(() => topRows.filter(row => type === '' || row.item === type));
// The bar shows a price against the most expensive one on the screen.
const share = (chaos: number) => Math.max(4, chaos / (rows.value[0]?.chaos ?? chaos) * 100) + '%';
const names = new Map(data.types.map(entry => [entry.item, entry.name]));
const icon = (item: string) => import.meta.env.BASE_URL + 'item-icons/' + icons[item as keyof typeof icons];
</script>

<style scoped>
.top { margin-bottom: 32px; }
h2 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; margin: 0 0 14px; font-size: 18px; }
small { color: var(--muted); font-size: 12px; font-weight: 400; }
ol { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 96px 56px minmax(0, 1fr) auto; align-items: center; gap: 16px; padding: 12px 18px; border-radius: 20px; background: var(--card); }
.price { display: grid; justify-items: end; }
.price :deep(.catalog-price) { font-size: 24px; color: #ffd18b; }
.art { display: grid; place-items: center; width: 56px; height: 60px; border-radius: 16px; background: #9d8fff1f; }
img { width: 40px; height: 46px; object-fit: contain; }
.bar { width: 100%; height: 5px; margin: 2px 0; border-radius: 99px; background: var(--panel-raised); }
.bar i { display: block; height: 100%; margin-left: auto; border-radius: 99px; background: var(--accent); }
li.hero { background: var(--hero); }
.hero :is(small, i, strong, .actions) { color: #e9e5ff; }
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
