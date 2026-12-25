<template>
  <section>
    <strong v-if="partial">Неполный разбор · цена не рассчитана</strong>
    <template v-else>
      <strong v-if="median">Медиана аналогов ≈ <CatalogPrice :rates="rates" :divines="median" compact /></strong>
      <strong v-else-if="estimate">Пробная цена ≈ <CatalogPrice :rates="rates" :divines="estimate" compact /></strong>
      <p v-if="percent !== undefined">Верхние {{ percent.toLocaleString('ru') }}% четвёрок по модели «Все билды» при равном спросе.</p>
      <p v-if="base">Все версии · poe.ninja ≈ <CatalogPrice compact :rates="rates" :divines="base" /></p>
      <details v-if="estimate">
        <summary>Как рассчитана пробная цена</summary>
        Ориентир для выставления, без данных о сделках. Базовую цену всех версий умножаем на квадратный корень из 50 / доля лучших в процентах, минимум ×1. Это гипотеза о премии за сочетание. Роллы и осквернение не учитываются.
      </details>
      <p v-else>Для оценки введи цены похожих колец.</p>
      <a :href="tradeLink(items, league)" target="_blank" rel="noopener">Сравнить эти моды на трейде<TradeMark /></a>
      <label>Цены аналогов в DIV · от трёх через пробел
        <input v-model="samples" placeholder="0,5  0,7  1" autocomplete="off">
      </label>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { Mod } from '../../studio/rings/kulemak.ts';

import { computed, ref } from 'vue';
import { items as uniques, league } from '../../data/uniques.json';
import { askingPrice, tradeLink } from '../../studio/rings/kulemak-import.ts';
import { model } from '../../studio/rings/kulemak.ts';

import CatalogPrice from '../catalog/CatalogPrice.vue';
import TradeMark from '../shared/TradeMark.vue';

const props = defineProps<{ items: Mod[], rates: ExchangeRates | undefined, partial: boolean }>();
const samples = ref('');
const median = computed(() => askingPrice(samples.value));
const base = uniques.find(item => item.name === 'Grip of Kulemak')?.price;
const percent = computed(() => {
  if (props.items.length !== 4 || props.partial)
    return undefined;

  const engine = model(-1, [1, 1, 1, 1]);
  const { better, count } = engine.rank([], engine.score(props.items));

  return Math.ceil((better + 1) / count * 10000) / 100;
});
const estimate = computed(() => base && percent.value ? base * Math.max(1, Math.sqrt(50 / percent.value)) : undefined);
</script>

<style scoped>
section { padding: 12px; background: var(--well); border-radius: 10px; margin: 6px 0 12px; font-size: 12px; color: var(--muted); }
p { margin: 4px 0; }
strong { color: #ffd29b; font-size: 14px; }
summary, a { cursor: pointer; color: var(--accent); }
label, a { display: block; margin-top: 8px; }
input { box-sizing: border-box; width: 100%; padding: 7px; color: var(--text); border: 1px solid var(--line); border-radius: 7px; background: var(--panel); }
</style>
