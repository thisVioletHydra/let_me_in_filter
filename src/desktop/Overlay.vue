<template>
  <!-- Windows draws the prices here; the Mac app draws the same chips natively. -->
  <div
    v-for="(row, index) in rows"
    :key="index"
    class="chip"
    :class="{ best: row.best }"
    :style="place(row)"
  >
    <span v-if="row.estimated" title="Оценка по объявлениям, не по продажам">≈</span>
    <template v-for="money in prices(row)" :key="money.unit">
      <span class="money">
        <b>{{ money.whole }}<small>{{ money.fraction }}</small></b>
        <img :src="money.icon" alt="">
        <i :class="money.unit">{{ money.unit }}</i>
      </span>
    </template>
    <span v-if="row.chaos === null || row.chaos === undefined">{{ row.text }}</span>
  </div>
</template>

<script setup lang="ts">
import { listen } from '@tauri-apps/api/event';
import { onMounted, onUnmounted, ref } from 'vue';

import chaosIcon from '../../src-tauri/src/money/chaos.webp';
import divineIcon from '../../src-tauri/src/money/divine.webp';

interface Row { estimated?: boolean; text: string; chaos?: number | null; div?: number | null; x: number; y: number; best: boolean }

const rows = ref<Row[]>([]);
let unlisten: (() => void) | undefined;

// Same rounding as the site and the Mac app: never three digits after the comma.
function money(value: number, unit: 'C' | 'DIV', icon: string) {
  const options = value >= 1
    ? { maximumFractionDigits: value >= 100 ? 0 : value >= 10 ? 1 : 2 }
    : { maximumSignificantDigits: 2 };
  const [whole, fraction] = value.toLocaleString('ru-RU', options).split(',');

  return { whole, fraction: fraction ? `,${fraction}` : '', unit, icon };
}

// Below a tenth of a divine the long tail says nothing that chaos does not.
function prices(row: Row) {
  return [
    ...(row.chaos === null || row.chaos === undefined ? [] : [money(row.chaos, 'C', chaosIcon)]),
    ...((row.div ?? 0) >= 0.1 ? [money(row.div ?? 0, 'DIV', divineIcon)] : []),
  ];
}

// A reward list at the right edge keeps its price on screen: 100% in `translate` is the chip itself.
function place(row: Row) {
  return {
    left: `calc(${row.x * 100}vw + 6px)`,
    top: `calc(${row.y * 100}vh - 14px)`,
    translate: `min(0px, ${100 - row.x * 100}vw - 12px - 100%)`,
  };
}

onMounted(async () => {
  unlisten = await listen<string>('rows', event => (rows.value = JSON.parse(event.payload) as Row[]));
});
onUnmounted(() => unlisten?.());
</script>

<style>
html, body { margin: 0; overflow: hidden; background: transparent; }
body { font: 700 13px 'Manrope Variable', system-ui, sans-serif; color: #fff; font-variant-numeric: tabular-nums; user-select: none; }
.chip { position: fixed; display: flex; align-items: center; gap: 12px; height: 28px; padding: 0 9px; white-space: nowrap; border-radius: 6px; background: rgb(10 15 28 / 94%); }
.chip .money { display: flex; align-items: center; gap: 4px; color: #ffd18b; }
.chip b { font-size: 18px; font-weight: 800; }
.chip small { font-size: 13px; }
.chip img { width: 19px; height: 19px; }
.chip i { font-size: 11px; font-style: normal; font-weight: 800; }
.chip i.C { color: #9d8fff; }
.chip i.DIV { color: #d6b5ff; }
.chip.best { background: #ffe600; color: #000; }
.chip.best .money, .chip.best i { color: #000; }
</style>
