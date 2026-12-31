<template>
  <section>
    <h2>Ориентир по расходникам</h2>
    <table v-if="cost.length">
      <thead><tr><th>Предмет</th><th>Шт.</th><th>Цена</th><th>Сумма</th></tr></thead>
      <tbody>
        <tr v-for="row in rows" :key="row.name">
          <td><ItemText :text="row.name" /></td>
          <td>1</td>
          <td colspan="2" v-if="row.price === undefined">нет цены</td>
          <template v-else><td v-for="i in 2" :key="i"><CatalogPrice compact :divines="row.price" :rates="rates" /></td></template>
        </tr>
      </tbody>
      <tfoot><tr><th colspan="2">По 1 шт.</th><td colspan="2"><CatalogPrice v-if="total !== undefined" compact :divines="total" :rates="rates" /><template v-else>нет цены</template></td></tr></tfoot>
    </table>
    <p v-else>Нет обязательного расходника в списке.</p>
    <small>Не полный бюджет забега: учти стоимость входа, камней пути, все применения табличек и расходники.</small>
    <div class="loot" v-if="example">
      <span>Пример добычи</span>
      <a v-if="unique" :data-peek="example" data-peek-unique :href="unique.url" target="_blank" rel="noopener"><img :src="unique.icon" alt="" draggable="false">{{ example }} ↗</a>
      <ItemText v-else :text="example" />
      <CatalogPrice v-if="quote" :divines="quote" :rates="rates" compact /><span v-else>нет цены</span>
      <small>За штуку · выпадение не гарантировано</small>
    </div>
    <details>
      <summary>Рассчитать чистый доход в DIV/час</summary>
      <p>Вводи только реальную выручку, а не оценку непроданного лута.</p>
      <label>Выручка от продаж, DIV<input type="number" min="0" step="any" v-model.number="loot"></label>
      <label>Все расходы, DIV<input type="number" min="0" step="any" v-model.number="spent"></label>
      <label>Полное время, мин<input type="number" min="1" v-model.number="minutes"></label>
      <strong v-if="rate !== undefined">{{ rate.toLocaleString('ru', { maximumFractionDigits: 2 }) }} DIV/час</strong>
      <small>Включай подготовку, забеги, неудачные попытки и время продажи.</small>
    </details>
  </section>
</template>
<script setup lang="ts">
import type { ExchangeRates } from '#market/economy.ts';
import type { Market } from '#market/snapshot.ts';

import { computed, inject, ref } from 'vue';
import { items } from '#shared/data/uniques.json';
import { viewHref, viewPath } from '#shared/catalog/catalog-route.ts';
import { itemContextKey } from '#shared/peek/item-context.ts';
import { netPerHour } from './run-budget.ts';

import CatalogPrice from '#shared/components/CatalogPrice.vue';
import ItemText from '#shared/components/ItemText.vue';

const props = defineProps<{
  example: string,
  cost: string[],
  market?: Market,
  rates?: ExchangeRates,
  known: Set<string>,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ open: [name: string] }>();
const ctx = inject(itemContextKey, null);
const rows = computed(() => props.cost.map(name => ({ name, price: ctx?.priceOf(name) })));
const total = computed(() => rows.value.some(row => row.price === undefined) ? undefined : rows.value.reduce((sum, row) => sum + (row.price ?? 0), 0));
const icons = new Map(Object.entries({
  "Atziri's Splendour": 'Armours_BodyArmours_Uniques_AtzirisSplendour',
  'Grip of Kulemak': 'Rings_Uniques_TokenOfPassage05',
  'Hand of Wisdom and Action': 'Armours_Gloves_Uniques_HandOfWisdomAndAction',
  'Morior Invictus': 'Armours_BodyArmours_Uniques_MoriorInvictus_M',
  Ingenuity: 'Belts_Uniques_Widowmaker',
}));
const unique = computed(() => {
  const icon = icons.get(props.example);
  const item = items.find(entry => entry.name === props.example && entry.base.startsWith('Runemastered') === false);
  if (icon === undefined || item === undefined)
    return undefined;

  return {
    price: item.price,
    icon: import.meta.env.BASE_URL + 'unique-icons/2DItems_' + icon + '.webp',
    url: viewHref(viewPath('Уникальные', '', item.name + ' ' + item.base)),
  };
});
const quote = computed(() => unique.value?.price ?? ctx?.priceOf(props.example));
const spent = ref<number>();
const loot = ref<number>();
const minutes = ref<number>();
const rate = computed(() => netPerHour(loot.value, spent.value, minutes.value));
</script>
<style scoped>
.loot,a { display:flex; align-items:center; flex-wrap:wrap; gap:10px }
.loot { padding-top:10px }
a { background:#3a2a1c; color:#ffe0b9; border:1px solid #ffb86b66; padding:2px 9px; border-radius:30px; text-decoration:none }
img { width:26px; height:28px; object-fit:contain }
section { padding:16px; background:var(--panel); border-radius:14px }
h2 { font-size:16px; margin:0 0 8px }
table { width:100%; font-size:13px; text-align:left; overflow-wrap:anywhere }
td,th { padding:6px 2px; border-bottom:1px solid var(--line) }
small { color:var(--muted) }
summary { margin-top:12px; cursor:pointer; color:var(--accent) }
label { display:inline-grid; margin:8px 12px 8px 0; font-size:12px; gap:4px }
input { max-width:100%; width:130px; padding:7px; border-radius:6px; background:var(--well); color:inherit; border:1px solid var(--line) }
strong { display:block; color:#8eeace }
@media(max-width:540px){ td:nth-child(3):not([colspan]),th:nth-child(3){ display:none } table { font-size:11px } }
</style>
