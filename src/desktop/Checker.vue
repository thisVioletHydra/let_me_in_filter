<template>
  <main class="checker" :data-scan="scan" @pointerdown="press">
    <div class="smoke" aria-hidden="true"><i></i><i></i><i></i></div>

    <header class="relic">
      <TomeArt />
      <span :key="presses" class="wave" :class="{ run: presses }" aria-hidden="true"></span>
    </header>

    <section class="action">
      <p class="about">Path of Exile 2: цены наград экспедиции прямо поверх игры</p>
      <button v-if="info.supported && !info.allowed" @click="invoke('permission')">Разрешить запись экрана</button>
      <p v-else :key="presses" class="keys" :class="{ hit: presses }"><kbd>{{ modifier }}</kbd><span>+</span><kbd>E</kbd></p>
    </section>

    <small class="build">{{ build }}</small>

    <div v-if="update.stage !== 'idle'" class="update" role="status">
      <button v-if="update.stage === 'ready'" type="button" :title="`Версия ${update.version} скачана`" @click="invoke('update_apply')">Обновить</button>
      <template v-else>
        <span>{{ update.stage === 'installing' ? 'Ставлю…' : `${update.version} · ${update.percent}%` }}</span>
        <progress max="100" :value="update.percent" />
      </template>
    </div>

    <BugReport v-if="report" @close="report = false" />

    <div ref="menu" class="menu" :class="{ open: opened, late: !info.snapshot || age > 30 }" @keydown.esc="opened = false">
      <button class="burger" aria-label="Меню" :aria-expanded="opened" @click="opened = !opened"><Menu :size="20" /></button>
      <div class="sheet" :class="{ shown: opened || scan === 'failed' || error }">
        <template v-if="opened">
          <label class="item" :class="{ saved }">
            <Shield :size="16" /><span>Лига</span>
            <input v-model="league" aria-label="Лига" @change="apply" @keydown.enter="apply">
          </label>
          <p class="item">
            <Coins :size="16" /><span>Прайс</span>
            <span class="value" :class="{ warn: age > 30 }">{{ price }}</span>
          </p>
          <template v-if="info.supported">
            <button type="button" class="item" :title="checked || 'Проверить обновления'" @click="check">
              <RefreshCw :size="16" /><span>Проверить обновления</span>
              <span class="value" role="status">{{ version }}</span>
            </button>
            <button type="button" class="item" @click="report = true; opened = false">
              <Bug :size="16" /><span>У меня баг</span>
              <ChevronRight :size="16" />
            </button>
          </template>
        </template>
        <p class="state" :class="{ error }" role="status" :title="state">{{ state }}</p>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { Bug, ChevronRight, Coins, Menu, RefreshCw, Shield } from 'lucide-vue-next';
import { computed, onMounted, onUnmounted, ref } from 'vue';

import BugReport from './BugReport.vue';
import TomeArt from './TomeArt.vue';

declare const __BUILD__: string;
const build = __BUILD__;
const modifier = navigator.userAgent.includes('Windows') ? 'Alt' : '⌥ Option';
const info = ref({ supported: false, enabled: false, allowed: false, message: '', version: '', snapshot: null as [string, string] | null });
const age = ref(0);
const error = ref('');
const league = ref(localStorage.getItem('league') ?? 'Conquerors of Wraeclast');
let timer: number | undefined;
// Visible answer to the hotkey: pressed → found | failed → rest.
const scan = ref<'rest' | 'pressed' | 'found' | 'failed'>('rest');
const presses = ref(0);
const saved = ref(false);
const opened = ref(false);
const report = ref(false);
const checked = ref('');

// Every press answers; the program itself asks GitHub at most once in five minutes.
async function check(): Promise<void> {
  checked.value ||= 'Проверяю…';
  checked.value = await invoke<string>('update_check');
}

// The row has room for a few words; the whole answer is in its tooltip.
const version = computed(() => {
  const answer = checked.value;

  if (answer.startsWith('Есть версия '))
    return `есть ${answer.slice('Есть версия '.length)}`;

  if (answer.startsWith('Стоит'))
    return 'свежая';

  if (answer.startsWith('Проверяю'))
    return 'проверяю…';

  return answer === '' ? info.value.version : 'не вышло';
});
const price = computed(() => (info.value.snapshot ? `${age.value} мин назад` : 'ждём…'));
const state = computed(() => {
  if (error.value !== '')
    return error.value;

  if (info.value.supported && !info.value.allowed)
    return 'Включите «Экспедиция» в записи экрана и перезапустите программу.';

  return info.value.message || `Откройте список наград и нажмите ${modifier} + E.`;
});
const menu = ref<HTMLElement>();

// Every click answers with a ring; a click outside the menu also closes it.
function press(event: PointerEvent): void {
  if (!menu.value?.contains(event.target as Node))
    opened.value = false;

  ripple(event);
}
let calm: number | undefined;
let unlisten: (() => void) | undefined;
// A newer build downloads by itself; the button installs it and restarts.
const update = ref({ stage: 'idle' as 'idle' | 'downloading' | 'ready' | 'installing', version: '', percent: 0 });
let unlistenUpdate: (() => void) | undefined;

function react(stage: typeof scan.value): void {
  window.clearTimeout(calm);
  scan.value = stage;

  if (stage === 'pressed') {
    presses.value += 1;

    return;
  }

  void refresh();
  calm = window.setTimeout(() => (scan.value = 'rest'), 2500);
}

function ripple(event: PointerEvent): void {
  const spot = document.createElement('span');

  spot.className = 'ripple';
  spot.style.left = `${event.clientX}px`;
  spot.style.top = `${event.clientY}px`;
  spot.addEventListener('animationend', () => spot.remove());
  document.body.append(spot);
}

async function refresh(): Promise<void> {
  info.value = await invoke<typeof info.value>('diagnostics');

  if (info.value.snapshot)
    age.value = Math.max(0, Math.floor((Date.now() - Date.parse(info.value.snapshot[1])) / 60_000));
}

onMounted(async () => {
  unlisten = await listen<typeof scan.value>('scan', event => react(event.payload));
  timer = window.setInterval(refresh, 1500);
  await refresh();

  if (info.value.supported) {
    unlistenUpdate = await listen<typeof update.value>('update', event => (update.value = event.payload));
    update.value = await invoke<typeof update.value>('update_state');
  }

  // The app has one job, so the hotkey is armed as soon as capture is allowed.
  if (info.value.allowed && !info.value.enabled)
    await apply();
});

onUnmounted(() => {
  window.clearInterval(timer);
  window.clearTimeout(calm);
  unlisten?.();
  unlistenUpdate?.();
});

window.addEventListener('blur', () => document.body.classList.add('idle'));
window.addEventListener('focus', () => document.body.classList.remove('idle'));

async function apply(): Promise<void> {
  try {
    await invoke('select_league', { league: league.value });
    localStorage.setItem('league', league.value);
    error.value = '';
    saved.value = true;
    window.setTimeout(() => (saved.value = false), 900);
    await refresh();
  } catch (cause) {
    error.value = String(cause);
  }
}
</script>

<style>
@font-face { font-family: 'Alegreya SC'; src: url('../assets/fonts/AlegreyaSC-Latin.woff2') format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: 'Alegreya SC'; src: url('../assets/fonts/AlegreyaSC-Cyrillic.woff2') format('woff2'); unicode-range: U+0400-045F, U+0490-0491; }

:root {
  color-scheme: dark;
  --night: #05070d;
  --steel: #6f86ab;
  --steel-light: #c3d3e6;
  --frost: #7fe3ff;
}
body {
  margin: 0;
  overflow: hidden;
  background: var(--night);
  color: #cfd9e8;
  font: 14px/1.45 'Manrope Variable', system-ui, sans-serif;
  text-align: center;
  user-select: none;
}
.checker {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  box-sizing: border-box;
  padding: 8px 22px 16px;
  background: radial-gradient(120% 70% at 50% 24%, #0c1426, #070b16 55%, var(--night));
}
.checker p { margin: 8px 0; }

.smoke { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
.smoke i {
  position: absolute;
  width: 130%;
  aspect-ratio: 2 / 1;
  background: radial-gradient(closest-side, rgb(70 140 230 / 26%), rgb(40 80 150 / 10%) 55%, transparent);
  animation: drift 14s ease-in-out infinite alternate;
}
.smoke i:nth-child(1) { top: 4%; left: -60%; }
.smoke i:nth-child(2) { top: 30%; left: 20%; animation-duration: 19s; animation-delay: -7s; }
.smoke i:nth-child(3) { bottom: -12%; left: -30%; animation-duration: 23s; animation-delay: -12s; }
@keyframes drift {
  from { transform: translate(-8%, 4%) scale(0.9) rotate(-6deg); opacity: 0.6; }
  to { transform: translate(14%, -8%) scale(1.15) rotate(8deg); opacity: 1; }
}

/* The painting takes whatever height is left, so the window never scrolls. */
header { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.relic { flex: 1; min-height: 0; }
.tome { position: relative; height: 100%; animation: hover 6s ease-in-out infinite alternate; }
/* Cut-out art: fit it inside whatever box is left without ever stretching it. */
.tome img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 14px 24px rgb(0 0 0 / 65%));
}
@keyframes hover { from { translate: 0 -3px; } to { translate: 0 4px; } }
.idle .tome { animation-play-state: paused; }

.action { display: grid; justify-items: center; padding: 6px 0 34px; }
.checker .about { margin: 0 0 4px; font-size: 12px; color: var(--steel); }
.build { position: absolute; inset: auto 0 10px; font-size: 10px; color: var(--steel); opacity: 0.55; }
.keys { display: flex; justify-content: center; align-items: center; gap: 10px; }

.menu { position: absolute; z-index: 2; top: 10px; right: 10px; }
.update { position: absolute; z-index: 1; top: 12px; left: 12px; display: grid; gap: 3px; justify-items: start; font-size: 11px; color: var(--steel-light); }
.update progress { width: 92px; height: 4px; appearance: none; background: #16213a; border: 0; border-radius: 2px; overflow: hidden; }
.update progress::-webkit-progress-bar { background: #16213a; }
.update progress::-webkit-progress-value { background: var(--frost); }
.checker .update button { padding: 3px 10px; font-size: 12px; }
.checker .menu .burger { display: grid; place-items: center; width: 34px; height: 34px; margin-left: auto; padding: 0; background: none; border: 0; color: var(--steel); opacity: 0.35; transition: opacity 0.15s, color 0.15s, scale 0.08s; }
.checker .menu .burger:hover, .checker .menu.open .burger { opacity: 1; color: var(--steel-light); }
.sheet { position: absolute; top: 40px; right: 0; width: 300px; box-sizing: border-box; padding: 4px; text-align: left; font-size: 13px; background: rgb(9 13 23 / 97%); border: 1px solid #334460; border-radius: 8px; visibility: hidden; opacity: 0; transition: opacity 0.15s, visibility 0.15s; }
.sheet.shown { visibility: visible; opacity: 1; }
/* Every row is the same: icon, name, then its value or an arrow at the right edge. */
.checker .sheet .item { display: grid; grid-template-columns: 16px auto minmax(0, 1fr); align-items: center; gap: 10px; box-sizing: border-box; width: 100%; height: 38px; margin: 0; padding: 0 10px; font: inherit; color: inherit; text-align: left; background: none; border: 0; border-radius: 5px; }
.item > :last-child { justify-self: end; }
.item svg { color: var(--steel); }
.checker .sheet button.item:hover { background: #16213a; filter: none; }
.checker .sheet button.item:active { scale: 1; background: #1d2b4a; }
.value { overflow: hidden; max-width: 100%; white-space: nowrap; text-overflow: ellipsis; color: var(--steel); font-variant-numeric: tabular-nums; }
.value.warn { color: #e8c27a; }
.checker .sheet .item input { box-sizing: border-box; width: 100%; padding: 3px 8px; text-align: right; text-overflow: ellipsis; }
.checker .sheet .state { display: -webkit-box; overflow: hidden; margin: 0; padding: 8px 10px 6px; min-height: 3em; font-size: 11px; line-height: 1.5; color: var(--steel); overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.sheet .item + .state { border-top: 1px solid #1f2b42; margin-top: 4px; }
.checker .sheet .state.error { color: #ffb0ba; -webkit-line-clamp: 6; }
.checker kbd {
  padding: 4px 14px;
  font: 18px 'Alegreya SC', serif;
  color: #eaf6ff;
  background: linear-gradient(#56698c, #222d45);
  border: 1px solid var(--steel-light);
  border-radius: 5px;
  box-shadow: 0 3px 0 #0b101c, 0 0 14px rgb(80 170 255 / 35%);
}
.checker b { color: var(--frost); }
.checker input { flex: 1; min-width: 0; }
.checker input, .checker button {
  font: inherit;
  color: #eaf2ff;
  padding: 6px 10px;
  text-align: center;
  background: #070b14;
  border: 1px solid #4a5d82;
  border-radius: 4px;
}
.checker button { cursor: pointer; background: linear-gradient(#3d5075, #1a2439); border-color: var(--steel-light); }
.checker input:focus-visible, .checker button:focus-visible { outline: 2px solid var(--frost); outline-offset: 2px; }
/* The window sits behind the game most of the time: do not animate there. */
.idle .smoke i { animation-play-state: paused; }

.relic { position: relative; transition: filter 0.2s; }
.wave { position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px; border: 3px solid var(--frost); border-radius: 50%; box-shadow: 0 0 30px var(--frost), inset 0 0 30px var(--frost); opacity: 0; pointer-events: none; }
.wave.run { animation: wave 0.7s ease-out; }
@keyframes wave { from { transform: scale(0.2); opacity: 1; } to { transform: scale(2.8); opacity: 0; } }
.keys.hit kbd { animation: press 0.45s ease-out; }
@keyframes press { 30% { translate: 0 4px; box-shadow: 0 0 0 #0b101c, 0 0 34px var(--frost); background: #7fb8e8; color: #03101d; } }
[data-scan='pressed'] .relic { animation: reading 0.6s ease-in-out infinite alternate; }
@keyframes reading { from { filter: brightness(1); scale: 1; } to { filter: brightness(1.7) drop-shadow(0 0 18px var(--frost)); scale: 1.04; } }
[data-scan='found'] .relic { animation: found 0.9s ease-out; }
@keyframes found { 25% { filter: brightness(2.2) drop-shadow(0 0 34px var(--frost)); scale: 1.12; } }
[data-scan='failed'] .relic, [data-scan='failed'] .action { animation: shake 0.45s; }
[data-scan='failed'] .sheet { border-color: #ff7a8a; }
.checker[data-scan='failed'] .sheet .state { color: #ffb0ba; -webkit-line-clamp: 6; }
.checker[data-scan='pressed'] .burger, .checker[data-scan='found'] .burger { opacity: 1; color: var(--frost); }
.checker[data-scan='failed'] .burger { opacity: 1; color: #ff7a8a; }
@keyframes shake { 20%, 60% { translate: -9px 0; } 40%, 80% { translate: 9px 0; } }

.checker button { transition: scale 0.08s, filter 0.15s; }
.checker button:hover, .checker input:hover { filter: brightness(1.35); border-color: var(--frost); }
.checker button:active { scale: 0.94; }
.checker .row.saved input { animation: saved 0.9s ease-out; }
.ripple { position: fixed; z-index: 9; width: 16px; height: 16px; margin: -8px; border: 2px solid #7fe3ff; border-radius: 50%; pointer-events: none; animation: ripple 0.45s ease-out forwards; }
@keyframes ripple { to { transform: scale(4.5); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .checker *, .ripple { animation-duration: 0.01s !important; animation-iteration-count: 1 !important; } }
</style>
