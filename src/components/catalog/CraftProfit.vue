<template>
  <section class="profit">
    <header><strong>Сколько останется с учётом промахов</strong><small>Все цены в Divine</small></header>
    <p>{{ odds }}. Это сценарий при равных шансах свойств. Реальные веса неизвестны. Для продажи учитывай и остальные свойства.</p>
    <div class="fields">
      <label>Цена основы<input type="number" min="0" step="any" v-model.number="base"></label>
      <label v-if="white">Алхимия<input type="number" min="0" step="any" v-model.number="setup"></label>
      <label v-if="white">Прошло отбор, %<input type="number" min="0.01" max="100" step="any" v-model.number="qualified" placeholder="Замерь"></label>
      <label>Материалы после отбора<input type="number" min="0" step="any" v-model.number="materials"></label>
      <label>Шанс успеха, %<input type="number" min="0.01" max="100" step="any" v-model.number="chance" placeholder="Введи шанс"></label>
      <label>Продажа при успехе<input type="number" min="0" step="any" v-model.number="sale" placeholder="Цена с трейда"></label>
      <label>Продажа при промахе<input type="number" min="0" step="any" v-model.number="miss"></label>
    </div>
    <p v-if="white">Введи стоимость белой основы или 0 для бесплатной. Из 10 основ после алхимии подошли 2 — укажи 20%. Брак до перековки считается потерей. Укажи цену результата без обязательных +3 и скорости.</p>
    <p v-else>Для найденной базы оставь цену её возможной продажи или поставь 0, чтобы считать только расход валюты. Если выбрасываешь промахи, оставь 0 в последнем поле.</p>
    <div class="metrics" v-if="estimate" aria-live="polite">
      <span>На перековку с отбором<b>{{ fmt(estimate.cost) }}</b></span>
      <span>Расход до успеха<b>{{ fmt(estimate.perHit) }}</b></span>
      <span>Цена без убытка<b>{{ fmt(estimate.breakEven) }}</b></span>
      <span>В среднем за попытку<b :class="estimate.net >= 0 ? 'gain' : 'loss'">{{ fmt(estimate.net) }}</b></span>
    </div>
    <p v-else>Заполни поля для расчёта. Цены от 0, проценты больше 0 и до 100 включительно.</p>
    <small>Прибыль за попытку = шанс × цена успеха + шанс промаха × цена промаха − затраты. Дорогие лоты могут долго не продаваться.</small>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

import { craftProfit } from '../../studio/craft-profit.ts';

const props = defineProps<{
  white: boolean
  odds: string
  initialBase?: number
  initialSale?: number
  initialMaterials?: number
  initialChance?: number
  initialSetup?: number
}>();
const base = ref(props.initialBase);
const sale = ref(props.initialSale);
const miss = ref(0);
const setup = ref(props.initialSetup);
const qualified = ref<number>();
const materials = ref(props.initialMaterials);
const chance = ref(props.initialChance);
const estimate = computed(() => {
  const values = [base.value, props.white ? setup.value : 0, materials.value, sale.value, miss.value];
  const rates = [props.white ? qualified.value : 100, chance.value];

  if (!values.every(validPrice) || !rates.every(validPercent)) return undefined;

  return craftProfit(values[0], values[1], rates[0] / 100, values[2], rates[1] / 100, values[3], values[4]);
});

function validPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function validPercent(value: unknown): value is number {
  return validPrice(value) && value > 0 && value <= 100;
}

function fmt(value: number) {
  return value.toLocaleString('ru', { maximumFractionDigits: 3 }) + ' Div';
}
</script>

<style scoped>
.profit { background:#1b293e; padding:18px; border-radius:14px; margin:20px 0 }
header { display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px }
small,p,label,.metrics { color:#bfcee1; font-size:13px }
.fields,.metrics { display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr)); margin:14px 0 }
label { display:flex; flex-direction:column; justify-content:flex-end; gap:5px }
input { box-sizing:border-box; width:100%; background:#111c2e; color:white; border:1px solid #435a77; border-radius:8px; padding:9px; font-size:16px }
b { display:block; color:#ffdcaa; font-size:18px }
.gain { color:#76efbf }
.loss { color:#ff9689 }
</style>
