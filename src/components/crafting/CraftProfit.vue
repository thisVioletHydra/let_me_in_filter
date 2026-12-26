<template>
  <section class="profit">
    <header><strong>Ожидаемая прибыль за попытку</strong><small>Все цены в Divine</small></header>
    <p>{{ odds }}. Расчёт предполагает равные шансы исходов. Точные вероятности неизвестны.</p>
    <div class="fields">
      <label>Цена основы<input type="number" min="0" step="any" v-model.number="base"></label>
      <label v-if="white">Первый шаг<input type="number" min="0" step="any" v-model.number="setup"></label>
      <label v-if="white">Прошло отбор, %<input type="number" min="0.01" max="100" step="any" v-model.number="qualified" placeholder="Замерь"></label>
      <label>До перековки включительно<input type="number" min="0" step="any" v-model.number="materials"></label>
      <label v-if="initialSuccess">Расходы после успеха<input type="number" min="0" step="any" v-model.number="success"></label>
      <label>Шанс метки, %<input type="number" min="0.01" max="100" step="any" v-model.number="chance" placeholder="Введи шанс"></label>
      <label>Продажа при успехе<input type="number" min="0" step="any" v-model.number="sale" placeholder="Цена с трейда"></label>
      <label>Продажа при неудаче<input type="number" min="0" step="any" v-model.number="miss"></label>
    </div>
    <p v-if="white">Введи стоимость белой основы или 0 для бесплатной. Если после первого шага из 10 подошли 6, укажи 60%. Доход от отбракованных основ считаем нулевым. Подставь цену предмета с похожими свойствами.</p>
    <p v-else>Для найденной базы оставь цену её возможной продажи или поставь 0, чтобы считать только расход валюты. Если предмет не удастся продать, укажи 0 в последнем поле.</p>
    <div v-if="estimate" aria-live="polite">
      <p class="decision" :class="estimate.net <= 0 || estimate.hitRate <= 0.1 ? 'loss' : 'gain'">
        <strong v-if="estimate.net <= 0">При указанных ценах расходы не окупаются.</strong>
        <strong v-else-if="estimate.hitRate <= 0.1">Не чаще одного успеха на десять основ. Проверь цену уже отобранной синей основы.</strong>
        <strong v-else>Крафт окупается при цене продажи выше {{ fmt(estimate.breakEven) }}.</strong>
        В среднем нужно {{ (1 / estimate.hitRate).toLocaleString('ru', { maximumFractionDigits: 1 }) }} шт. на один успешный крафт.
      </p>
      <div class="metrics">
        <span>До перековки с отбором<b>{{ fmt(estimate.cost) }}</b></span>
        <span>Расход до успеха<b>{{ fmt(estimate.perHit) }}</b></span>
        <span>Цена без убытка<b>{{ fmt(estimate.breakEven) }}</b></span>
        <span>Среднее на перековку<b :class="estimate.net >= 0 ? 'gain' : 'loss'">{{ fmt(estimate.net) }}</b></span>
        <span v-if="white">Успех с пола<b>{{ (estimate.hitRate * 100).toLocaleString('ru', { maximumFractionDigits: 2 }) }}%</b></span>
        <span v-if="white">Среднее на основу<b :class="estimate.perBase >= 0 ? 'gain' : 'loss'">{{ fmt(estimate.perBase) }}</b></span>
      </div>
    </div>
    <p v-else>Заполни поля для расчёта. Цены от 0, проценты больше 0 и до 100 включительно.</p>
    <small>Расчёт учитывает стоимость отбора, материалы и цену продажи при каждом исходе. Срок продажи не учитывается.</small>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { craftProfit } from '../../studio/crafting/profit.ts';

const props = defineProps<{
  white: boolean
  odds: string
  initialBase?: number
  initialSale?: number
  initialMaterials?: number
  initialChance?: number
  initialSetup?: number
  initialSuccess?: number
}>();
const base = ref(props.initialBase);
const sale = ref(props.initialSale);
const miss = ref(0);
const success = ref(props.initialSuccess ?? 0);
const setup = ref(props.initialSetup);
const qualified = ref<number>();
const materials = ref(props.initialMaterials);
const chance = ref(props.initialChance);
const estimate = computed(() => {
  const values = [base.value, props.white ? setup.value : 0, materials.value, sale.value, miss.value, success.value];
  const rates = [props.white ? qualified.value : 100, chance.value];

  if (!values.every(validPrice) || !rates.every(validPercent)) return undefined;

  return craftProfit(values[0], values[1], rates[0] / 100, values[2], rates[1] / 100, values[3], values[4], values[5]);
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
.profit { background:var(--card); padding:18px; border-radius:14px; margin:20px 0 }
header { display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px }
small,p,label,.metrics { color:var(--muted); font-size:13px }
.fields,.metrics { display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr)); margin:14px 0 }
label { display:flex; flex-direction:column; justify-content:flex-end; gap:5px }
input { box-sizing:border-box; width:100%; background:var(--card); color:white; border:1px solid var(--stroke); border-radius:8px; padding:9px; font-size:16px }
b { display:block; color:#ffdcaa; font-size:18px }
.decision { padding:12px 16px; border-left:3px solid currentColor; background:var(--card); border-radius:6px }
.decision strong { display:block }
.gain { color:#76efbf }
.loss { color:#ff9689 }
</style>
