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
      <div v-if="market && pages" ref="snapshot" class="snapshot automatic">
        <button ref="ring" type="button" class="ring" :aria-expanded="open" aria-controls="snapshot-details" :aria-label="`Снимок ${shortTime}. Подробности`" @click="open = !open">
          <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true" :class="{ pending }">
            <circle cx="18" cy="18" r="15" />
            <circle class="arc" cx="18" cy="18" r="15" pathLength="100" :stroke-dasharray="(progress * 100) + ' 100'" />
          </svg>
          <span class="ring-value">{{ percent }}</span>
        </button>
        <time :datetime="market.fetchedAt">{{ shortTime }}</time>
        <div v-if="open" id="snapshot-details" class="details">
          <dl>
            <dt>Обновление</dt>
            <dd>каждые 30 мин</dd>
            <dt>Снимок</dt>
            <dd><time :datetime="market.fetchedAt">{{ marketTime }}</time></dd>
            <dt>Следующий</dt>
            <dd>{{ nextRun }} · {{ remaining === 1 ? '≤ 1 мин' : 'через ' + remaining + ' мин' }}</dd>
            <template v-if="pending">
              <dt>Статус</dt>
              <dd class="delay" role="status">Новый снимок ещё не получен</dd>
            </template>
          </dl>
        </div>
      </div>
      <div v-else-if="market" class="snapshot">
        <dt>Обновлено</dt>
        <dd><time :datetime="market.fetchedAt">{{ marketTime }}</time></dd>
      </div>
    </dl>
    <div v-if="pages && (dirty || settings || baseRules.length || mapChanges.length)" class="user-settings" role="status">
      <span v-if="dirty" class="unsaved" title="Настройки сохранятся в этом браузере, когда скачаешь фильтр">● Не сохранено</span>
      <span v-else title="Настройки лежат в этом браузере">✓ Сохранено</span>
      <button v-if="settings || baseRules.length || mapChanges.length" type="button" class="text-button" @click="resetSettings">
        Сбросить всё
      </button>
    </div>
    <div class="top-actions">
      <input ref="fileInput" type="file" accept=".filter,text/plain" hidden @change="importFilter">
      <button class="button subtle icon-action" title="Импорт" aria-label="Импорт" @click="fileInput?.click()">
        <Upload :size="18" />
      </button>
      <button class="button icon-action" title="Проверить синтаксис" aria-label="Проверить синтаксис" aria-haspopup="dialog" @click="emit('validate')">
        <ShieldCheck :size="18" />
      </button>
      <button v-if="pages" class="button icon-action" title="Скопировать для GGG" aria-label="Скопировать для GGG" @click="copyForGgg">
        <ClipboardCopy :size="18" />
      </button>
      <button class="button" :class="{ primary: !connected }" aria-label="Скачать .filter" @click="exportFilter">
        <Download :size="17" /><span>{{ connected ? 'Экспорт' : 'Скачать .filter' }}</span>
      </button>
      <a class="button follow-link" :href="followUrl" target="_blank" rel="noopener" title="Фильтр на сайте GGG: нажми Follow, и обновления придут в игру сами">
        <BellPlus :size="17" /><span>Follow</span>
      </a>
      <button v-if="connected" class="button primary" :disabled="saving || loading" @click="save">
        {{ saving ? 'Записываю…' : 'Сохранить в игру' }}
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { useStudioDocument } from '../../composables/use-studio-document.ts';
import type { useStudioPrices } from '../../composables/use-studio-prices.ts';

import { BellPlus, ClipboardCopy, Download, ShieldCheck, Upload } from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { mapChanges } from '../../studio/map-changes.ts';
import { baseRules } from '../../studio/base-rules.ts';
import { formatPrice, moneyIcons } from '../../composables/use-studio-prices.ts';

import { followUrl } from '../../studio/public-links.ts';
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
  copyForGgg,
  dirty,
  settings,
  resetSettings,
} = props.files;

const { nextRun, pending, progress, remaining } = props.files.refresh;

const open = ref(false);
const snapshot = ref<HTMLElement>();
const ring = ref<HTMLButtonElement>();
const percent = computed(() => `${Math.round(progress.value * 100)}%`);

function closeOnOutside(event: PointerEvent): void {
  const target = event.target instanceof Node ? event.target : null;
  const root = snapshot.value ?? null;
  const outside = target !== null && root !== null && root.contains(target) === false;
  if (open.value && outside)
    open.value = false;
}

function closeOnEscape(event: KeyboardEvent): void {
  if (open.value && event.key === 'Escape') {
    open.value = false;
    ring.value?.focus();
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', closeOnOutside);
  document.addEventListener('keydown', closeOnEscape);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOnOutside);
  document.removeEventListener('keydown', closeOnEscape);
});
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
/* The label stays on narrow screens, where other buttons turn into icons. */
.topbar .follow-link span { display: inline; }
.follow-link { display: inline-flex; align-items: center; gap: 6px; color: var(--text); text-decoration: none; white-space: nowrap; }
.follow-link:hover { background: #465571; color: white; }
.user-settings { display: flex; align-items: center; gap: 8px; margin-inline-start: auto; font-size: 12px; color: #79dbba; white-space: nowrap; }
.user-settings .unsaved { color: #ffca8e; }
.user-settings + .top-actions { margin-inline-start: 0; }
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
  gap: 8px;
  padding: 0 0 0 12px;
  border-inline-start: 1px solid var(--line-hover);
}
.automatic .ring {
  position: relative;
  display: grid;
  place-items: center;
  inline-size: 36px;
  block-size: 36px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}
.topbar .automatic .ring:hover:not(:disabled) { background: transparent; }
.automatic .ring:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.automatic svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.automatic circle { fill: none; stroke: #43516b; stroke-width: 3; }
.automatic .arc { stroke: #79dbba; stroke-linecap: round; transition: stroke-dasharray 5s linear; }
.automatic .pending .arc { stroke: #ffca8e; }
.automatic .ring-value { font-size: 9px; font-weight: 700; color: var(--text); font-variant-numeric: tabular-nums; }
.automatic time { font-size: 12px; font-weight: 600; color: var(--text); }
.topbar .market-rates .automatic .details {
  position: absolute;
  inset-block-start: calc(100% + 8px);
  inset-inline-end: 0;
  z-index: 30;
  min-inline-size: 280px;
  padding: 12px 14px;
  border: 1px solid var(--line-hover);
  border-radius: 8px;
  background: var(--panel-raised);
  box-shadow: 0 10px 28px rgb(0 0 0 / 35%);
  white-space: normal;
}
.automatic .details dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 0; }
.automatic .details dt { font-size: 11px; color: var(--muted); }
.automatic .details dd { margin: 0; font-size: 12px; color: var(--text); white-space: nowrap; }
.automatic .details .delay { color: #ffca8e; white-space: normal; }
@media (prefers-reduced-motion: reduce) {
  .automatic .arc { transition: none; }
}
@media (max-width: 800px) {
  .topbar .market-rates .automatic { flex-basis: auto; }
}
</style>
