<template>
  <header class="topbar">
    <slot />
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
    <div v-if="pages && dirty" class="user-settings" role="status">
      <span class="unsaved" title="Настройки сохранятся в этом браузере, когда скачаешь фильтр">● Не сохранено</span>
    </div>
    <slot name="back" />
    <div class="top-actions">
      <input ref="fileInput" type="file" accept=".filter,text/plain" hidden @change="importFilter">
      <a class="button primary online-link" :href="followUrl" target="_blank" rel="noopener" data-tip="Фильтр на сайте GGG: нажми там Follow, и обновления будут приходить в игру сами">
        <BellPlus :size="17" /><span class="online-long">Установить онлайн-фильтр</span><span class="online-short">Онлайн-фильтр</span>
      </a>
      <div ref="menu" class="menu" @focusout="closeMenuOnLeave">
        <button ref="burger" type="button" class="button burger" :aria-expanded="menuOpen" aria-controls="header-menu" @click="menuOpen = !menuOpen">
          <Menu :size="19" aria-hidden="true" /><span class="desktop-menu-name">Меню</span><span class="mobile-more">Ещё</span>
        </button>
        <div v-show="menuOpen" id="header-menu" class="menu-panel" @click="selectMenuAction">
          <h2 class="menu-section">{{ english ? 'Loot filter' : 'Лут-фильтр' }}</h2>
          <slot name="menu" />
          <button v-if="connected" type="button" :disabled="saving || loading" @click="save">
            <Save :size="17" aria-hidden="true" />{{ saving ? 'Записываю…' : 'Сохранить в игру' }}
          </button>
          <button type="button" class="menu-action" @click="exportFilter">
            <Download :size="17" aria-hidden="true" />{{ connected ? (english ? 'Export' : 'Экспорт') : 'Скачать .filter' }}
          </button>
          <button type="button" @click="fileInput?.click()">
            <Upload :size="17" />Импортировать свой фильтр
          </button>
          <button v-if="pages" type="button" title="Общий фильтр со свежими ценами, без твоих настроек" @click="copyForGgg">
            <ClipboardCopy :size="17" />Скопировать для сайта GGG
          </button>
          <button v-if="pages && (settings || baseRules.length || mapChanges.length)" type="button" class="reset" @click="resetSettings">
            <RotateCcw :size="17" />Сбросить мои настройки
          </button>
          <h2 class="menu-section menu-divider">{{ english ? 'Applications' : 'Приложения' }}</h2>
          <a class="menu-action" :href="expeditionWindowsUrl" title="Цены наград экспедиции поверх игры, по Alt+E. Установщик для Windows без подписи: в SmartScreen нажми «Подробнее», затем «Выполнить в любом случае»">
            <MonitorDown :size="17" aria-hidden="true" />Скачать «Экспедицию» для Windows
          </a>
          <section v-if="economy" class="mobile-market" aria-label="Ориентировочные курсы">
            <h2>Ориентировочные курсы</h2>
            <p v-if="market" class="market-league">{{ market.league }}</p>
            <dl class="mobile-rates">
              <div v-for="rate in marketRates" :key="`${rate.from}-${rate.to}`">
                <dt class="money">1 <img :src="moneyIcons[rate.from]" :alt="rate.from" width="16" height="16"></dt>
                <dd class="money">≈ {{ formatPrice(rate.amount) }} <img :src="moneyIcons[rate.to]" :alt="rate.to" width="16" height="16"></dd>
              </div>
            </dl>
            <dl v-if="market" class="mobile-snapshot">
              <dt>Снимок</dt>
              <dd><time :datetime="market.fetchedAt">{{ marketTime }}</time></dd>
              <template v-if="pages">
                <dt>Обновление</dt>
                <dd>каждые 30 мин</dd>
                <dt>Следующий</dt>
                <dd>{{ nextRun }} · {{ remaining === 1 ? '≤ 1 мин' : 'через ' + remaining + ' мин' }} · {{ percent }}</dd>
                <template v-if="pending">
                  <dt>Статус</dt>
                  <dd role="status">Новый снимок ещё не получен</dd>
                </template>
              </template>
            </dl>
          </section>
          <p class="disclaimer" lang="en">This product isn't affiliated with or endorsed by Grinding Gear Games in any way.</p>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { useStudioDocument } from '#shared/studio/use-studio-document.ts';
import type { useStudioPrices } from '#shared/studio/use-studio-prices.ts';

import { storeToRefs } from 'pinia';
import { BellPlus, ClipboardCopy, Download, Menu, MonitorDown, RotateCcw, Save, Upload } from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useMapChangesStore } from '#features/map-tiers/map-changes.ts';
import { useBaseRulesStore } from '#shared/studio/base-rules.ts';
import { formatPrice, moneyIcons } from '#shared/studio/use-studio-prices.ts';
import { expeditionWindowsUrl, followUrl } from '#shared/catalog/public-links.ts';
import { english } from '#i18n/locale.ts';

const { changes: mapChanges } = storeToRefs(useMapChangesStore());
const { rules: baseRules } = storeToRefs(useBaseRulesStore());

const props = defineProps<{
  files: ReturnType<typeof useStudioDocument>,
  prices: ReturnType<typeof useStudioPrices>,
}>();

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

const menuOpen = ref(false);
const menu = ref<HTMLElement>();
const burger = ref<HTMLButtonElement>();

function selectMenuAction(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest('button, a')) {
    menuOpen.value = false;
    burger.value?.focus();
  }
}

function closeMenuOnLeave(event: FocusEvent): void {
  // Safari does not focus clicked buttons, so only a move to a real element elsewhere closes the menu.
  const next = event.relatedTarget;
  if (next instanceof Node && menu.value?.contains(next) === false)
    menuOpen.value = false;
}

function closeOnOutside(event: PointerEvent): void {
  const target = event.target instanceof Node ? event.target : null;
  if (target !== null && menu.value?.contains(target) === false)
    menuOpen.value = false;

  const root = snapshot.value ?? null;
  const outside = target !== null && root !== null && root.contains(target) === false;
  if (open.value && outside)
    open.value = false;
}

function closeOnEscape(event: KeyboardEvent): void {
  if (menuOpen.value && event.key === 'Escape') {
    menuOpen.value = false;
    burger.value?.focus();

    return;
  }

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
</script>

<style scoped>
.online-link { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; white-space: nowrap; }
.topbar .online-link .online-long { display: inline; }
.topbar .online-link .online-short { display: none; }
@media (max-width: 900px) {
  .topbar .online-link .online-long { display: none; }
  .topbar .online-link .online-short { display: inline; }
}
/* The editor header also holds the search field. */
@media (max-width: 1500px) {
  #app:has(.workspace) .online-link .online-long { display: none; }
  #app:has(.workspace) .online-link .online-short { display: inline; }
}
/* The menu opens leftwards, so its button stays at the right edge. */
@media (max-width: 800px) {
  .topbar .top-actions { margin-inline-start: auto; }
}
.menu { position: relative; display: flex; }
.topbar .burger { background: transparent; color: var(--text); padding: 0 10px; }
.topbar .burger[aria-expanded='true'] { background: #465571; }
.menu-panel {
  position: absolute;
  inset-block-start: calc(100% + 10px);
  inset-inline-end: 0;
  z-index: 30;
  display: grid;
  gap: 2px;
  inline-size: min(340px, calc(100vw - 24px));
  max-block-size: calc(100dvh - 90px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border: 1px solid var(--line-hover);
  border-radius: 12px;
  background: var(--panel-raised);
  box-shadow: 0 10px 28px rgb(0 0 0 / 35%);
}
.topbar .menu-panel :deep(button), .topbar .menu-panel a.menu-action {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  min-height: 44px;
  gap: 10px;
  padding: 10px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  white-space: normal;
  text-align: start;
  text-decoration: none;
}
.topbar .menu-panel a.menu-action:hover { background: var(--card); }
.topbar .menu-panel svg { flex: none; }
.menu-section { margin: 0; padding: 7px 12px 4px; color: var(--muted); font-size: 11px; font-weight: 650; }
.menu-divider { border-top: 1px solid var(--stroke); margin-top: 4px; }
.menu-panel .disclaimer { inline-size: 0; min-inline-size: 100%; margin: 0; padding: 8px 12px 4px; border-block-start: 1px solid var(--line-hover); color: var(--quiet); font-size: 10.5px; line-height: 1.4; }
.topbar .menu-panel .reset { border-block-start: 1px solid var(--line-hover); border-radius: 0 0 8px 8px; }
/* Native title tooltips wait about a second, so these show at once. */
.top-actions [data-tip] { position: relative; }
.top-actions [data-tip]:is(:hover, :focus-visible)::after {
  content: attr(data-tip);
  position: absolute;
  inset-block-start: calc(100% + 10px);
  inset-inline-end: 0;
  z-index: 30;
  inline-size: max-content;
  max-inline-size: 240px;
  padding: 8px 10px;
  border: 1px solid var(--line-hover);
  border-radius: 8px;
  background: var(--panel-raised);
  box-shadow: 0 10px 28px rgb(0 0 0 / 35%);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  text-align: start;
  white-space: normal;
  pointer-events: none;
}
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

.topbar .burger .desktop-menu-name { position: absolute; inline-size: 1px; block-size: 1px; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
.topbar .mobile-market, .topbar .mobile-more { display: none; }
@media (max-width: 800px) {
  #app .topbar > .market-rates { display: none; }
  .topbar .top-actions { margin-inline-start: auto; padding: 0; border: 0; gap: 4px; }
  .topbar .button { min-height: 44px; }
  .topbar .burger { min-width: 44px; padding-inline: 8px; gap: 5px; }
  .topbar .burger .mobile-more { display: inline; }
  .topbar .burger .desktop-menu-name { display: none; }
  .topbar .menu-panel {
    inline-size: min(352px, calc(100vw - 24px));
    max-block-size: calc(100dvh - 90px);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .topbar .mobile-market { display: block; margin: 4px 0; padding: 12px; border-block-start: 1px solid var(--stroke); }
  .mobile-market h2 { margin: 0 0 8px; font-size: 13px; }
  .market-league { margin: 0 0 10px; color: var(--muted); font-size: 12px; }
  .mobile-rates { display: grid; gap: 5px; margin: 0; }
  .mobile-rates > div { display: flex; justify-content: space-between; gap: 10px; }
  .mobile-market dd { margin: 0; font-size: 12px; }
  .mobile-rates dt { font-size: 12px; }
  .mobile-snapshot { display: grid; grid-template-columns: auto 1fr; gap: 6px 10px; margin: 12px 0 0; }
  .mobile-snapshot dt { color: var(--muted); font-size: 12px; }
}
@media (max-width: 374px) {
  .topbar .burger svg { display: none; }
}
</style>
