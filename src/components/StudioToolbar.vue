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
      <div v-if="market && pages" class="snapshot automatic" tabindex="0" :aria-label="`Снимок ${shortTime}. Подробности при наведении`">
        <svg viewBox="0 0 36 36" width="18" height="18" aria-hidden="true" :class="{ pending }">
          <circle cx="18" cy="18" r="15" />
          <circle class="arc" cx="18" cy="18" r="15" pathLength="100" :stroke-dasharray="(progress * 100) + ' 100'" />
        </svg>
        <time :datetime="market.fetchedAt">{{ shortTime }}</time>
        <div class="details" role="tooltip">
          <p>Автообновление рынка каждые 30 мин</p>
          <p>Снимок · <time :datetime="market.fetchedAt">{{ marketTime }}</time></p>
          <p class="schedule">Следующий запуск в {{ nextRun }} · {{ remaining === 1 ? '≤ 1 мин' : 'через ' + remaining + ' мин' }}</p>
          <p v-if="pending" class="delay" role="status">Новый снимок ещё не получен</p>
        </div>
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
import { computed, ref } from 'vue';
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
const shortTime = computed(() => market.value
  ? new Date(market.value.fetchedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  : '');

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
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 0 0 12px;
  border-inline-start: 1px solid var(--line-hover);
  cursor: default;
  outline: none;
}
.automatic svg { flex: none; transform: rotate(-90deg); }
.automatic circle { fill: none; stroke: #43516b; stroke-width: 3; }
.automatic .arc { stroke: #79dbba; stroke-linecap: round; transition: stroke-dasharray 5s linear; }
.automatic .pending .arc { stroke: #ffca8e; }
.automatic time { font-size: 12px; font-weight: 600; color: var(--text); }
.automatic .details {
  white-space: normal;
  position: absolute;
  inset-block-start: calc(100% + 8px);
  inset-inline-end: 0;
  z-index: 30;
  display: none;
  min-inline-size: 260px;
  padding: 10px 12px;
  border: 1px solid var(--line-hover);
  border-radius: 8px;
  background: var(--panel-raised);
  box-shadow: 0 10px 28px rgb(0 0 0 / 35%);
}
.automatic:hover .details,
.automatic:focus-visible .details { display: grid; gap: 4px; }
.automatic .details p { margin: 0; font-size: 11px; color: var(--muted); }
.automatic .details .schedule { color: var(--muted); }
.automatic .details .delay { color: #ffca8e; }
@media (prefers-reduced-motion: reduce) {
  .automatic .arc { transition: none; }
}
@media (max-width: 800px) {
  .topbar .market-rates .automatic { flex-basis: auto; }
}
</style>
