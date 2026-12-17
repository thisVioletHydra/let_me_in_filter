<template>
  <header class="topbar">
    <div class="identity">
      <span class="logomark" aria-hidden="true"><i></i><i></i><i></i></span><strong>Loot Studio</strong>
    </div>
    <slot />
    <div class="session">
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
      <button class="button subtle" @click="fileInput?.click()">
        Импорт
      </button>
      <button class="button" aria-haspopup="dialog" @click="emit('validate')">
        Проверить синтаксис
      </button>
      <button class="button" :class="{ primary: !connected }" @click="exportFilter">
        {{ connected ? 'Экспорт' : 'Скачать .filter' }}
      </button>
      <button v-if="connected" class="button primary" :disabled="saving || loading" @click="save">
        {{ saving ? 'Записываю…' : 'Сохранить в игру' }}
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { useStudioDocument } from '../use-studio-document.ts';
import type { useStudioPrices } from '../use-studio-prices.ts';

import { ref } from 'vue';
import { formatPrice, moneyIcons } from '../use-studio-prices.ts';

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
