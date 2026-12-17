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
      <table class="economy-table">
        <thead>
          <tr>
            <th scope="col">
              Тир
            </th><th scope="col">
              От — до
            </th><th scope="col">
              Медиана
            </th><th scope="col">
              Позиций
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="band in marketBands" :key="band.tier">
            <th scope="row">
              {{ band.tier }}
            </th>
            <td>{{ band.total ? `${formatPrice(convertPrice(band.low))} – ${formatPrice(convertPrice(band.high))}` : '—' }}</td>
            <td>{{ formatPrice(convertPrice(band.median)) }}</td>
            <td>{{ band.total }}</td>
          </tr>
        </tbody>
      </table>
      <p>По котировкам, распределённым по порогам генератора. Суммы указаны в выбранной валюте.</p>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import type { useStudioDocument } from '../use-studio-document.ts';
import type { useStudioPrices } from '../use-studio-prices.ts';

import { units } from '#market/economy';
import { poolLabels } from '#market/tiers';
import { computed, useTemplateRef } from 'vue';
import { formatPrice } from '../use-studio-prices.ts';

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  prices: ReturnType<typeof useStudioPrices>,
  marketPool: string,
}>();

const { market, economy, economyUnit } = props.files;

const { marketTime, convertPrice } = props.prices;

const economyDialog = useTemplateRef<HTMLDialogElement>('economyDialog');
const marketBands = computed(() => economy.value?.pools.get(props.marketPool) ?? []);

function openEconomy(): void {
  const dialog = economyDialog.value;
  if (dialog && !dialog.open)
    dialog.showModal();
}

defineExpose({ open: openEconomy });
</script>
