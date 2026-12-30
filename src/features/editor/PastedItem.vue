<template>
  <div class="pasted" role="status">
    <h2>{{ item.name }}</h2>
    <p class="meta">{{ meta }}</p>
    <ul>
      <li v-for="(line, index) in item.lines" :key="index">
        {{ line.text }}<small v-if="line.tier">T{{ line.tier }}</small>
      </li>
    </ul>
    <div class="next">
      <h3>Что дальше</h3>
      <p>{{ advice }}</p>
      <button v-if="recipe" class="button" @click="openCraft">Открыть крафт этой базы</button>
      <a v-if="trade" class="button" :href="trade" target="_blank" rel="noopener">Цены на трейде<TradeMark /></a>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio.ts';
import type { extractItem } from '#shared/studio/extractor.ts';

import { computed } from 'vue';
import { usePendingCraftStore } from '#features/craft-bases/pending.ts';
import { targets } from '#features/craft-bases/targets.ts';

import bases from '#features/craft-bases/data/magic-bases.json';
import TradeMark from '#shared/components/TradeMark.vue';

const pendingCraft = usePendingCraftStore();

const props = defineProps<{
  item: NonNullable<ReturnType<typeof extractItem>>,
  rule: Rule | undefined,
  priced: boolean,
  league: string | undefined,
}>();
const emit = defineEmits<{ craft: [] }>();

const meta = computed(() => {
  const { sample } = props.item;

  return [sample.itemClass === 'Stackable Currency' ? 'Валюта' : sample.itemClass, sample.rarity, sample.itemLevel ? 'iLvl ' + sample.itemLevel : '', sample.stack > 1 ? '×' + sample.stack : '']
    .filter(Boolean)
    .join(' · ');
});
const recipe = computed(() => ['Normal', 'Magic'].includes(props.item.sample.rarity) && !props.item.sample.corrupted
  && [...bases, ...targets].some((entry) => entry.base === props.item.base || entry.ru === props.item.base));
const craftBase = computed(() => /craft bases|Magic bases/iu.test(props.rule?.header ?? ''));
const advice = computed(() => {
  if (recipe.value)
    return 'Для этой базы есть разбор крафта. Он проверит уровень и свойства твоей вещи.';

  if (props.priced)
    return 'Цена из снимка рынка показана ниже.';

  if (craftBase.value)
    return 'Фильтр подсветил саму базу как крафтовую. Это не оценка её свойств. Готового рецепта на сайте нет, поэтому сначала сравни цены похожих вещей.';

  return 'Цены в снимке нет. Сравни с похожими вещами на трейде.';
});
const trade = computed(() => {
  const { item, league, priced } = props;
  if (!league || priced || /currency|gem/iu.test(item.sample.itemClass))
    return '';

  const query = {
    type: item.localBase,
    name: item.sample.rarity === 'Unique' && item.title ? item.title : undefined,
    status: { option: 'securable' },
    stats: [{ type: 'and', filters: [] }],
    filters: { type_filters: { filters: { rarity: { option: item.sample.rarity.toLowerCase() } } } },
  };
  const host = /[а-яё]/iu.test(item.localBase) ? 'ru' : 'www';

  return 'https://' + host + '.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
});

function openCraft(): void {
  pendingCraft.text = props.item.text;
  emit('craft');
}
</script>

<style scoped>
.pasted { padding: 12px 14px; background: #19332f; border-radius: 10px; overflow-wrap: anywhere; }
h2 { margin: 0; font-size: 18px; }
h3 { margin: 0; font-size: 13px; color: var(--success); }
.meta { margin: 2px 0 8px; color: var(--muted); font-size: 12px; }
ul { margin: 0; padding: 0; list-style: none; font-size: 13px; }
small { margin-left: 6px; color: var(--muted); }
.next { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); }
.next p { margin: 4px 0 8px; font-size: 13px; }
.next .button { display: inline-flex; margin-right: 8px; text-decoration: none; }
</style>
