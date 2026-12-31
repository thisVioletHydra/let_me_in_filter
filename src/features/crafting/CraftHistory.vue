<template>
  <div class="history" :class="{ roomy }">
    <div class="list">
      <h2><History :size="15" /> История</h2>
      <ol v-if="thrown.length">
        <li v-for="entry in thrown" :key="entry.number" :value="entry.number">
          <img v-if="spriteFor(entry.name)" :src="spriteFor(entry.name)" alt=""><span class="term" :data-peek="entry.name">{{ entry.name }}</span><em v-if="entry.got" :title="entry.got">→ {{ entry.got }}</em>
        </li>
      </ol>
      <p v-else class="note">Примените валюту, чтобы увидеть результат.</p>
      <p v-if="source || note" class="note"><template v-if="source">Метод: <a :href="source.url" target="_blank" rel="noopener">{{ source.label }}</a>. </template>{{ note }}</p>
    </div>
    <div class="spending">
      <LevelChart title="Потрачено, divine" :height="roomy ? 150 : 160" :width="roomy ? 230 : 720" :labels="line.map((_, index) => String(index))" :series="[{ tone: 'chosen', values: line }]" :tip="tip" />
      <details v-if="bill.total" class="note" :open="!roomy">
        <summary><Receipt :size="14" /> Расчёт: {{ bill.total }} шт.</summary>
        <p v-for="row in bill.rows" :key="row.name"><span class="term" :data-peek="row.name">{{ row.name }}</span> ×{{ row.count }}: <Money v-if="row.cost !== undefined" unit="Divine">{{ amount(row.cost) }}</Money><template v-else>цены нет, в сумму не входит</template></p>
        <label>Цена одной базы, divine <input v-model.number="price" type="number" min="0" step="0.1"></label>
        <p><a :href="bill.link" target="_blank" rel="noopener">Цена базы на трейде<TradeMark /></a></p>
        <p v-if="bill.date">Цены poe.ninja от {{ bill.date }}.</p>
      </details>
    </div>
  </div>
</template>

<script setup lang="ts">
// What was thrown and what came of it, and what that cost.
import { History, Receipt } from 'lucide-vue-next';
import { computed } from 'vue';
import { amount } from '#market/cost.ts';

import LevelChart from '#features/level/LevelChart.vue';
import Money from '#shared/components/Money.vue';
import TradeMark from '#shared/components/TradeMark.vue';

const props = defineProps<{
  log: { name: string, total: number, got?: string }[],
  bill: { total: number, rows: { name: string, count: number, cost: number | undefined }[], date: string, link: string },
  source: { label: string, url: string } | undefined,
  note: string | undefined,
  roomy: boolean,
  spriteFor: (name: string) => string | undefined,
}>();
const price = defineModel<number | undefined>('price');
// Newest first; omens are part of the throw they rode on.
const thrown = computed(() => props.log.map((entry, index) => ({ ...entry, number: index + 1 })).filter(entry => !entry.name.startsWith('Omen')).slice(-8).reverse());
// The line starts at zero, so the chart keeps its place before the first use.
const line = computed(() => [0, ...props.log.map(entry => entry.total)]);
const tip = (index: number) => {
  const entry = props.log[index - 1];

  return entry === undefined ? 'Пока ничего не потрачено' : `${index}. ${entry.name}: всего ${amount(entry.total)} divine`;
};
</script>

<style scoped>
.history { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 16px; align-items: start; min-height: 0; }
.list, .spending { min-width: 0; max-height: 100%; overflow: auto; scrollbar-width: thin; }
ol { margin: 0; padding: 0; list-style: none; font-size: 12.5px; }
li { display: flex; align-items: center; gap: 6px; min-height: 24px; white-space: nowrap; }
summary svg { vertical-align: -2px; color: var(--accent); }
li img { flex: none; width: 20px; height: 20px; object-fit: contain; }
em { min-width: 0; overflow: hidden; color: var(--muted); font-style: normal; text-overflow: ellipsis; }
.note { color: var(--muted); font-size: 12.5px; }
.term { text-decoration: none; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
a { color: var(--text); text-underline-offset: 3px; }
p { margin: 4px 0; }
input { width: 90px; padding: 5px 8px; border: 1px solid var(--stroke); border-radius: 10px; background: var(--card); color: inherit; font: inherit; }
/* A large window: the throws and the money stand side by side under the card. */
.history.roomy { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; align-items: stretch; }
h2 { display: flex; align-items: center; gap: 7px; margin: 0 0 6px; font-size: 13px; }
h2 svg { color: var(--accent); }
.roomy .list { min-height: 0; padding: 10px 12px; background: var(--panel); border: 1px solid var(--stroke); border-radius: 14px; }
li { min-height: 28px; }
li + li { border-top: 1px solid var(--stroke); }
.roomy .spending { min-height: 0; background: var(--panel); border: 1px solid var(--stroke); border-radius: 14px; padding: 12px; }
.roomy :deep(.chart) { padding: 0; border: 0; background: transparent; }
.roomy :deep(.readout) { color: var(--muted); min-height: 38px; font-size: 12px; }
.roomy summary { cursor: pointer; padding-top: 8px; border-top: 1px solid var(--stroke); }
.roomy .note { margin-top: 8px; }
@container (max-width: 760px) { .history { grid-template-columns: minmax(0, 1fr); } }
.roomy :deep(.chart h2) { font-size: 13px; }
@media (max-height: 880px) {
  .roomy :deep(.chart svg) { max-height: 106px; }
  .roomy :deep(.readout) { margin-block: 2px; }
}
</style>
