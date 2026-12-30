<template>
  <dialog ref="economyDialog" class="card economy-dialog" aria-labelledby="economy-title">
    <div class="card-top">
      <h2 id="economy-title">
        Цены тиров
      </h2>
      <button class="text-button" type="button" @click="economyDialog?.close()">
        Закрыть
      </button>
    </div>
    <div v-if="economy" class="economy-body">
      <label class="economy-unit">Валюта
        <select v-model="economyUnit">
          <option v-for="unit in units" :key="unit" :disabled="economy.rates[unit] === undefined">{{ unit }}</option>
        </select>
      </label>
      <p>{{ poolLabels[marketPool] ?? marketPool }} · {{ market?.league }} · снимок {{ marketTime }}</p>
      <div class="economy-scale">
        <template v-if="scale?.kind === 'median'">
          <p><b>S, SS и SSS — общие для всех механик:</b> S от 0,45 div, SS от 2,2 div, SSS от 11 div (Divine = 1 div в середине S).</p>
          <p><b>Ниже S шкала от медианы пула.</b> Медиана {{ scale.size }} позиций — {{ money(scale.median) }} {{ economyUnit }}<template v-if="scale.benchmark !== scale.median">, для Верисия не больше 25 × цена Verisium — {{ money(scale.benchmark) }} {{ economyUnit }}</template>. Опора — медиана, но не выше 0,45 / 8 div, чтобы A оставался дешевле S: {{ money(scale.lower) }} {{ economyUnit }}.</p>
          <p>Порог A…E = опора × множитель: ×4 · ×2 · ×1 · ×0,5 · ×0,2.</p>
        </template>
        <template v-else>
          <p v-if="scale?.kind === 'small'"><b>В пуле {{ scale.size }} позиции,</b> медиане верить нельзя, поэтому взята шкала валюты.</p>
          <p><b>Фиксированная шкала валюты.</b> Опора — Divine Orb = 1 div, он в середине S. Выше каждый тир в 5 раз дороже, границы в геометрических серединах: S от 1/√5 ≈ 0,45, SS от √5 ≈ 2,2, SSS от 5√5 ≈ 11 div.</p>
          <p>Ниже S пороги заданы вручную: 0,2 · 0,1 · 0,05 · 0,009 · 0,005 div.</p>
        </template>
      </div>
      <table class="economy-table">
        <thead>
          <tr>
            <th scope="col">Тир</th>
            <th scope="col">Порог</th>
            <th v-if="scale?.kind === 'median'" scope="col">Множитель</th>
            <th scope="col">Цены в тире</th>
            <th scope="col">Медиана</th>
            <th scope="col">Среднее</th>
            <th scope="col">Позиций</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(band, index) in marketBands" :key="band.tier">
            <th scope="row">{{ band.tier }}</th>
            <td>{{ threshold(band.from, band.to) }}</td>
            <td v-if="scale?.kind === 'median'">{{ index >= 3 && multiples[index] ? '×' + formatPrice(multiples[index]) : '—' }}</td>
            <td>{{ band.total ? `${money(band.low)} – ${money(band.high)}` : '—' }}</td>
            <td>{{ money(band.median) }}</td>
            <td>{{ money(band.mean) }}</td>
            <td>{{ band.total }}</td>
          </tr>
        </tbody>
      </table>
      <p>Предмет попадает в первый тир сверху, чей порог он достигает. Суммы указаны в {{ economyUnit }}.</p>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import type { useStudioDocument } from '../../shared/studio/use-studio-document.ts';
import type { useStudioPrices } from '../../shared/studio/use-studio-prices.ts';

import { units } from '#market/economy';
import { multiples, poolLabels } from '#market/tiers';
import { computed, useTemplateRef } from 'vue';
import { formatPrice } from '../../shared/studio/use-studio-prices.ts';

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  prices: ReturnType<typeof useStudioPrices>,
  marketPool: string,
}>();

const { market, economy, economyUnit } = props.files;

const { marketTime, convertPrice } = props.prices;

const economyDialog = useTemplateRef<HTMLDialogElement>('economyDialog');
const marketBands = computed(() => economy.value?.pools.get(props.marketPool) ?? []);
const scale = computed(() => economy.value?.scales.get(props.marketPool));

function money(divines: number | undefined): string {
  return formatPrice(convertPrice(divines));
}

function threshold(from: number, to: number | undefined): string {
  if (to === undefined)
    return `от ${money(from)}`;

  return from === 0 ? `до ${money(to)}` : `${money(from)} – ${money(to)}`;
}

function openEconomy(): void {
  const dialog = economyDialog.value;
  if (dialog && !dialog.open)
    dialog.showModal();
}

defineExpose({ open: openEconomy });
</script>

<style scoped>
.economy-scale { display: grid; gap: 4px; margin-block: 8px; padding: 8px 10px; border-radius: 8px; background: var(--well); font-size: 12px; line-height: 1.45; color: var(--muted); }
.economy-scale b { color: var(--text); }
</style>
