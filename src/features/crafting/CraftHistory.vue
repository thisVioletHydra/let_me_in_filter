<template>
  <div class="history journal-entry">
    <button type="button" aria-haspopup="dialog" @click="open('history', $event)"><History :size="16" /> История <b>{{ thrown.length }}</b></button>
    <button type="button" aria-haspopup="dialog" @click="open('cost', $event)"><Receipt :size="16" /> Расходы <b>{{ spendingSummary }}</b></button>
    <dialog ref="dialog" aria-label="Журнал крафта" @close="trigger?.focus()" @click.self="backdrop" @keydown.esc.stop.prevent="dialog?.close()">
      <header><h2>Журнал крафта</h2><button type="button" aria-label="Закрыть" @click="dialog?.close()"><X :size="18" /></button></header>
      <nav aria-label="Раздел журнала">
        <button type="button" :aria-pressed="tab === 'history'" @click="tab = 'history'">История</button>
        <button type="button" :aria-pressed="tab === 'cost'" @click="tab = 'cost'">Расходы</button>
      </nav>
      <div class="body">
        <section v-if="tab === 'history'" class="list">
          <ol v-if="thrown.length">
            <li v-for="entry in thrown" :key="entry.number" :value="entry.number">
              <img v-if="spriteFor(entry.name)" :src="spriteFor(entry.name)" alt=""><span class="term" :data-peek="entry.name">{{ entry.name }}</span><em v-if="entry.got" :title="entry.got">→ {{ entry.got }}</em>
            </li>
          </ol>
          <p v-else class="note">Примените валюту, чтобы увидеть результат.</p>
          <p v-if="source || note" class="note"><template v-if="source">Метод: <a :href="source.url" target="_blank" rel="noopener">{{ source.label }}</a>. </template>{{ note }}</p>
        </section>
        <section v-else class="spending">
          <LevelChart v-if="line.some(value => value > 0)" title="Потрачено, divine" :height="150" :width="roomy ? 520 : 360" :labels="line.map((_, index) => String(index))" :series="[{ tone: 'chosen', values: line }]" :tip="tip" />
          <p v-else class="note">{{ bill.total ? 'Нет оценённых расходов для графика.' : 'Пока ничего не потрачено.' }}</p>
          <details v-if="bill.total" class="note" open>
            <summary><Receipt :size="14" /> Расчёт: {{ bill.total }} шт.</summary>
            <p v-for="row in bill.rows" :key="row.name"><span class="term" :data-peek="row.name">{{ row.name }}</span> ×{{ row.count }}: <Money v-if="row.cost !== undefined" unit="Divine">{{ amount(row.cost) }}</Money><template v-else>цены нет, в сумму не входит</template></p>
            <label>Цена одной базы, divine <input v-model.number="price" type="number" min="0" step="0.1"></label>
            <p><a :href="bill.link" target="_blank" rel="noopener">Цена базы на трейде<TradeMark /></a></p>
            <p v-if="bill.date">Цены poe.ninja от {{ bill.date }}.</p>
          </details>
        </section>
      </div>
    </dialog>
  </div>
</template>
<script setup lang="ts">
// What was thrown and what came of it, and what that cost.
import { History, Receipt, X } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { amount, costSum } from '#market/cost.ts';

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
const spendingSummary = computed(() => {
  const { rows } = props.bill;

  if (rows.length && rows.every(row => row.cost === undefined))
    return 'нет цен';

  const prefix = rows.some(row => row.cost === undefined) ? 'от ' : '';

  return `${prefix}${amount(costSum(rows))} div`;
});
const tab = ref<'history' | 'cost'>('history');
const dialog = ref<HTMLDialogElement>();
const trigger = ref<HTMLElement>();
function open(target: typeof tab.value, event: MouseEvent) {
  tab.value = target;
  trigger.value = event.currentTarget as HTMLElement;
  dialog.value?.showModal();
}
function backdrop(event: MouseEvent) {
  const rect = dialog.value?.getBoundingClientRect();
  if (rect === undefined)
    return;

  const outsideX = event.clientX < rect.left || event.clientX > rect.right;
  const outsideY = event.clientY < rect.top || event.clientY > rect.bottom;

  if (outsideX || outsideY)
    dialog.value?.close();
}
// Newest first; omens are part of the throw they rode on.
const thrown = computed(() => props.log.map((entry, index) => ({ ...entry, number: index + 1 })).filter(entry => !entry.name.startsWith('Omen')).reverse());
// The line starts at zero, so the chart keeps its place before the first use.
const line = computed(() => [0, ...props.log.map(entry => entry.total)]);
const tip = (index: number) => {
  const entry = props.log[index - 1];

  return entry === undefined ? 'Пока ничего не потрачено' : `${index}. ${entry.name}: всего ${amount(entry.total)} divine`;
};
</script>

<style scoped>
.history, header, nav { display: flex; align-items: center; gap: 8px; }
.history.journal-entry { height: fit-content; align-self: start; flex-wrap: wrap; align-content: start; }
button { cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid var(--stroke); border-radius: 9px; padding: 6px 10px; min-height: 32px; color: var(--text); background: var(--panel); font: inherit; }
.history button { font-size: 13px; }
button:hover, button[aria-pressed=true] { border-color: var(--accent); }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
b, .history svg { color: var(--accent); }
dialog { box-sizing: border-box; width: min(620px, calc(100vw - 20px)); max-inline-size: none; min-height: min(330px, 85dvh); max-height: min(780px, 90dvh); padding: 16px; margin: auto; overflow: hidden; color: var(--text); background: var(--panel, #171b24); border: 1px solid var(--stroke); border-radius: 16px; }
dialog[open] { display: flex; flex-direction: column; gap: 12px; }
dialog::backdrop { background: #070a10bb; }
header { justify-content: space-between; }
h2 { font-size: 18px; margin: 0; }
.spending :deep(.grid text), .spending :deep(.axis) { font-size: 12px; }
.body { min-height: 0; overflow: auto; overscroll-behavior: contain; overflow-wrap: anywhere; }
ol { margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 22px minmax(0,1fr); gap: 4px 8px; padding: 8px 0; }
li + li { border-top: 1px solid var(--stroke); }
li img { width: 20px; height: 20px; object-fit: contain; }
li .term, li em { grid-column: 2; }
li em, .note { color: var(--muted); font-style: normal; }
a { color: var(--text); }
summary { cursor: pointer; }
summary svg { vertical-align: middle; }
input { max-width: 7em; color: inherit; background: var(--panel); border: 1px solid var(--stroke); }
@media (pointer: coarse), (max-width: 600px) { button { min-height: 44px; } }
</style>
