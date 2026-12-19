<template>
  <header class="topbar">
    <slot />
    <div class="session" :title="buildHash">
      <i></i>{{ connected ? 'Локальный режим' : 'Режим файла' }}
    </div>
    <code class="build-hash" title="Хеш сборки Loot Studio">{{ buildHash }}</code>
    <dl v-if="economy" class="market-rates" :title="`Ориентировочные курсы poe.ninja · ${market?.league} · ${marketTime}`" aria-label="Ориентировочные курсы">
      <div v-for="rate in marketRates" :key="`${rate.from}-${rate.to}`">
        <dt class="money">
          1 <img draggable="false" :src="moneyIcons[rate.from]" :alt="rate.from" :title="rate.from" width="16" height="16">
        </dt>
        <dd class="money">
          ≈ {{ formatPrice(rate.amount) }} <img draggable="false" :src="moneyIcons[rate.to]" :alt="rate.to" :title="rate.to" width="16" height="16">
        </dd>
      </div>
      <div v-if="market && pages" class="snapshot automatic" title="Местное время · Уникальные предметы обновляются ежедневно">
        <dt>
          <svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true" :class="{ pending }">
            <circle cx="18" cy="18" r="15" />
            <circle class="arc" cx="18" cy="18" r="15" pathLength="100" :stroke-dasharray="(progress * 100) + ' 100'" />
          </svg>
          Автообновление рынка каждые 30 мин
        </dt>
        <dd>Снимок · <time :datetime="market.fetchedAt">{{ marketTime }}</time></dd>
        <dd class="schedule">Следующий запуск в {{ nextRun }} · {{ remaining === 1 ? '≤ 1 мин' : 'через ' + remaining + ' мин' }}</dd>
        <dd v-if="pending" class="delay" role="status">Новый снимок ещё не получен</dd>
      </div>
      <div v-else-if="market" class="snapshot">
        <dt>Обновлено</dt>
        <dd><time :datetime="market.fetchedAt">{{ marketTime }}</time></dd>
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
  pages,
  connected,
  loading,
  saving,
  market,
  economy,
  save,
  importFilter,
  exportFilter,
} = props.files;

const { nextRun, pending, progress, remaining } = props.files.refresh;
const { marketRates, marketTime } = props.prices;

const fileInput = ref<HTMLInputElement>();
const buildHash = ref(initialBuildHash);

import.meta.hot?.on('studio:build', (hash: unknown) => {
  if (typeof hash === 'string')
    buildHash.value = hash;
});
</script>

<style scoped>
.topbar .market-rates .snapshot {
  display: grid;
  gap: 2px;
  padding-inline-start: 14px;
  border-inline-start: 1px solid var(--line-hover);
  border-radius: 0;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.snapshot dt { font-size: 11px; }
.snapshot dd { font-size: 13px; }
@media (max-width: 1130px) {
  .topbar .market-rates .snapshot { display: flex; gap: 6px; align-items: center; }
}
@media (max-width: 800px) {
  .topbar .market-rates .snapshot {
    flex-basis: 100%;
    justify-content: center;
    border: 0;
    padding: 0;
  }
}
.topbar .market-rates .automatic {
  display: grid;
  position: relative;
  padding-left: 48px;
  gap: 2px;
  align-content: center;
}
.automatic svg { position: absolute; left: 12px; top: calc(50% - 13px); transform: rotate(-90deg); }
.automatic circle { fill: none; stroke: #43516b; stroke-width: 3; }
.automatic .arc { stroke: #79dbba; stroke-linecap: round; transition: stroke-dasharray 5s linear; }
.automatic .pending .arc { stroke: #ffca8e; }
.automatic .schedule, .automatic .delay { font-size: 11px; font-weight: 500; color: var(--muted); }
.automatic .delay { color: #ffca8e; }
@media (prefers-reduced-motion: reduce) {
  .automatic .arc { transition: none; }
}
@media (max-width: 800px) {
  .topbar .market-rates .automatic { flex-basis: auto; }
}
</style>
