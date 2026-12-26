<template>
  <section class="metrics page-body">
    <header class="page-head">
      <h1>Метрики</h1>
      <button type="button" @click="emit('back')">← Все предметы</button>
    </header>
    <p class="lead">Насколько свежий каждый раздел. Цены биржи и уникальных сайт забирает сам каждые 30 минут, остальное обновляется руками.</p>

    <div class="totals" role="group" aria-label="Итого">
      <StatCard v-for="state in states" :key="state.id" :title="state.title" :tone="state.tone">
        {{ counts[state.id] }}
        <template #hint>{{ state.hint }}</template>
        <template #icon><component :is="state.icon" :size="22" /></template>
      </StatCard>
    </div>

    <section aria-labelledby="farm-title">
      <h2 id="farm-title">Стратегии фарма <small>{{ farm.length }}</small></h2>
      <ol class="farm">
        <li v-for="row in farm" :key="row.id">
          <button type="button" :class="row.verdict" :title="row.checked ? `Проверено ${days.format(row.checked)}` : undefined" @click="emit('open', 'Стратегии фарма', row.id)">
            <i aria-hidden="true"></i>
            <span class="name">{{ row.name }}</span>
            <span class="verdict">{{ verdicts[row.verdict] }}</span>
          </button>
        </li>
      </ol>
    </section>

    <section v-for="block in blocks" :key="block.title">
      <h2>{{ block.title }} <small>{{ block.rows.length }}</small></h2>
      <p class="hint">{{ block.hint }}</p>
      <ol>
        <li v-for="row in block.rows" :key="row.id">
          <button type="button" :class="rowFreshness(row, now)" @click="emit('open', row.group, row.category)">
            <i aria-hidden="true"></i>
            <span class="name">{{ row.name }}<span class="sr">: {{ titles[rowFreshness(row, now)] }}</span></span>
            <span class="stamps">
              <span v-for="stamp in row.stamps" :key="stamp.label" :class="freshness(stamp, now)" :title="stamp.at ? exact.format(stamp.at) : undefined">
                <small>{{ stamp.label }}{{ stamp.auto ? ' · авто' : '' }}</small>
                <time v-if="stamp.at" :datetime="stamp.at.toISOString()">{{ ago(stamp) }}</time>
                <time v-else>нет даты</time>
              </span>
            </span>
          </button>
        </li>
      </ol>
    </section>
  </section>
</template>

<script setup lang="ts">
import type { Freshness, MetricRow, Stamp } from '../../studio/guides/metrics.ts';

import { CircleCheck, Clock, TriangleAlert } from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useExchange } from '../../composables/use-exchange.ts';
import { freshness, rowFreshness, updateQueue, verdicts } from '../../studio/guides/metrics.ts';
import { farmMetrics, metricRows } from '../../studio/guides/metrics-rows.ts';
import StatCard from '../shared/StatCard.vue';

const props = defineProps<{ marketFetched: string | undefined, categories: string[] }>();
const emit = defineEmits<{ back: [], open: [group: string, category?: string] }>();

const states = [
  { id: 'fresh', title: 'Свежие', tone: 'green', icon: CircleCheck, hint: 'руками до 3 дней, авто до 2 часов' },
  { id: 'aging', title: 'Стареют', tone: 'gold', icon: Clock, hint: 'руками до 8 дней, авто до суток' },
  { id: 'stale', title: 'Залежались', tone: 'red', icon: TriangleAlert, hint: 'всё, что старше' },
] as const;
const titles: Record<Freshness, string> = { fresh: 'свежий', aging: 'стареет', stale: 'залежался' };

const now = ref(Date.now());
let timer: number | undefined;
onMounted(() => { timer = window.setInterval(() => { now.value = Date.now(); }, 60_000); });
onBeforeUnmount(() => window.clearInterval(timer));

const farm = farmMetrics();
const exchange = useExchange();
const rows = computed(() => metricRows(props.marketFetched, props.categories, exchange.value?.to));
const counts = computed(() => {
  const total = { fresh: 0, aging: 0, stale: 0 };

  for (const row of rows.value) total[rowFreshness(row, now.value)]++;

  return total;
});
const manual = (row: MetricRow) => row.stamps.some((stamp) => !stamp.auto);
const blocks = computed(() => [
  { title: 'Очередь на обновление', hint: 'Обновляется руками. Сверху то, что не трогали дольше всех.', rows: updateQueue(rows.value.filter(manual)) },
  { title: 'Обновляются сами', hint: 'Если тут не зелёное, сборка сайта не смогла забрать цены.', rows: rows.value.filter((row) => !manual(row)) },
]);

const exact = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' });
const days = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const relative = new Intl.RelativeTimeFormat('ru-RU', { numeric: 'auto', style: 'short' });

// Automatic data is dated to the minute, hand-checked data to the calendar day.
function ago({ at, auto }: Stamp): string {
  if (at === undefined)
    return '';

  if (auto) {
    const minutes = Math.max(0, Math.round((now.value - at.getTime()) / 60_000));
    if (minutes < 60) return relative.format(-minutes, 'minute');

    if (minutes < 1440) return relative.format(-Math.round(minutes / 60), 'hour');

    return relative.format(-Math.round(minutes / 1440), 'day');
  }

  const passed = Math.round((new Date(now.value).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);

  return `${days.format(at)} · ${relative.format(-Math.max(0, passed), 'day')}`;
}
</script>

<style scoped>
.metrics { grid-area: 2 / 2 / 3 / -1; min-width: 0; overflow: auto; container-type: inline-size; line-height: 1.4; }
.page-head { justify-content: space-between; }
.page-head button { border: 1px solid var(--line); background: var(--panel-raised); color: var(--text); padding: 7px 13px; border-radius: 11px; font: inherit; font-size: 14px; cursor: pointer; }
h1, h2, p { margin: 0; }
h2 { font-size: 18px; margin-top: 24px; }
h2 small { color: var(--quiet); font-weight: 400; }
.lead, .hint { color: var(--muted); font-size: 14px; }
.hint { margin: 2px 0 10px; font-size: 13px; }
ul, ol { list-style: none; margin: 0; padding: 0; }
.totals { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
.fresh { --tone: var(--success); }
.aging { --tone: #ffda9c; }
.stale { --tone: var(--danger); }
ol { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(420px, 100%), 1fr)); gap: 8px; }
ol button { width: 100%; height: 100%; display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 14px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--panel); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
ol button:hover { background: var(--panel-raised); border-color: var(--line-hover); }
i { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--tone); }
.name { flex: 1; min-width: 0; font-size: 14px; font-weight: 650; }
.stamps { display: flex; gap: 18px; text-align: right; }
.stamps > span { display: grid; }
.stamps small { color: var(--quiet); font-size: 11px; }
time { color: var(--tone); font-size: 13px; white-space: nowrap; }
.works { --tone: var(--success); }
.disputed { --tone: #ffda9c; }
.unchecked { --tone: var(--quiet); }
.fake { --tone: var(--danger); }
#farm-title + ol { margin-top: 10px; }
ol.farm { grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); }
.verdict { color: var(--tone); font-size: 13px; white-space: nowrap; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media (max-width: 800px) { .metrics { grid-area: 2 / 1; } }
@container (max-width: 520px) {
  .totals { gap: 6px; }
  .totals :deep(.stat) { min-height: 0; padding: 10px; border-radius: 14px; }
  .totals :deep(.title) { padding: 0; font-size: 11px; }
  .totals :deep(:is(.hint, .chip)) { display: none; }
  ol button { flex-wrap: wrap; }
  .stamps { flex-basis: 100%; justify-content: flex-start; padding-left: 19px; text-align: left; }
}
</style>
