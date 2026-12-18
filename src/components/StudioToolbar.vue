<template>
  <header class="topbar">
    <slot />
    <div class="session" :title="buildHash">
      <i></i>{{ connected ? 'Локальный режим' : 'Режим файла' }}
    </div>
    <code class="build-hash" title="Хеш сборки Loot Studio">{{ buildHash }}</code>
    <dl v-if="economy" class="market-rates" :title="`poe.ninja · ${market?.league} · ${marketTime}`" aria-label="Рыночные курсы">
      <div v-for="rate in marketRates" :key="`${rate.from}-${rate.to}`">
        <dt class="money">
          {{ rate.prefix }}1 <img :src="moneyIcons[rate.from]" :alt="rate.from" :title="rate.from" width="16" height="16">
        </dt>
        <dd class="money">
          {{ formatPrice(rate.amount) }} <img :src="moneyIcons[rate.to]" :alt="rate.to" :title="rate.to" width="16" height="16">
        </dd>
      </div>
    </dl>
    <div class="top-actions">
      <input ref="fileInput" type="file" accept=".filter,text/plain" hidden @change="importFilter">
      <button class="button subtle icon-action" title="Импорт" aria-label="Импорт" @click="fileInput?.click()">
        <Upload :size="18" />
      </button>
      <button class="button icon-action" title="Проверить синтаксис" aria-label="Проверить синтаксис" aria-haspopup="dialog" @click="emit('validate')">
        <ShieldCheck :size="18" />
      </button>
      <button class="button" :class="{ primary: !connected }" aria-label="Скачать .filter" @click="exportFilter">
        <Download :size="17" /><span>{{ connected ? 'Экспорт' : 'Скачать .filter' }}</span>
      </button>
      <button v-if="connected" class="button primary" :disabled="saving || loading" @click="save">
        {{ saving ? 'Записываю…' : 'Сохранить в игру' }}
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { useStudioDocument } from '../composables/use-studio-document.ts';
import type { useStudioPrices } from '../composables/use-studio-prices.ts';

import { Download, ShieldCheck, Upload } from 'lucide-vue-next';
import { ref } from 'vue';
import { formatPrice, moneyIcons } from '../composables/use-studio-prices.ts';

import initialBuildHash from 'virtual:studio-build';

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  prices: ReturnType<typeof useStudioPrices>,
}>();

const emit = defineEmits<{ validate: [] }>();

const {
  connected,
  loading,
  saving,
  market,
  economy,
  save,
  importFilter,
  exportFilter,
} = props.files;

const { marketRates, marketTime } = props.prices;

const fileInput = ref<HTMLInputElement>();
const buildHash = ref(initialBuildHash);

import.meta.hot?.on('studio:build', (hash: unknown) => {
  if (typeof hash === 'string')
    buildHash.value = hash;
});
</script>
