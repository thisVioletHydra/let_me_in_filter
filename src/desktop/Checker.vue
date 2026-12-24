<template>
  <main class="checker" :data-scan="scan" @pointerdown="ripple">
    <div class="smoke" aria-hidden="true"><i></i><i></i><i></i></div>

    <header>
      <div class="relic">
        <TomeArt />
        <span :key="presses" class="wave" :class="{ run: presses }" aria-hidden="true"></span>
      </div>
      <h1>Экспедиция</h1>
      <p class="subtitle">Цены рун поверх игры</p>
    </header>

    <section class="plate">
      <template v-if="info.supported && !info.allowed">
        <p>Включите «Экспедиция» в записи экрана и перезапустите программу.</p>
        <button @click="invoke('permission')">Открыть настройки Mac</button>
      </template>
      <template v-else>
        <p :key="presses" class="keys" :class="{ hit: presses }"><kbd>⌥ Option</kbd><span>+</span><kbd>E</kbd></p>
        <p>Откройте <b>Runeshape Combinations</b> и нажмите клавиши.</p>
        <label :class="{ saved }">Лига <input v-model="league" @change="apply" @keydown.enter="apply"></label>
        <p v-if="info.snapshot" class="price" :class="{ late: age > 30 }">
          Прайс {{ age }} мин назад<template v-if="age > 30"> · задерживается</template>
        </p>
        <p v-else class="price late">Ожидаем прайс…</p>
      </template>
    </section>

    <p class="status" role="status">{{ error || info.message }}</p>
  </main>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { onMounted, onUnmounted, ref } from 'vue';

import TomeArt from './TomeArt.vue';

const info = ref({ supported: false, enabled: false, allowed: false, message: '', snapshot: null as [string, string] | null });
const age = ref(0);
const error = ref('');
const league = ref('Conquerors of Wraeclast');
let timer: number | undefined;
// Visible answer to the hotkey: pressed → found | failed → rest.
const scan = ref<'rest' | 'pressed' | 'found' | 'failed'>('rest');
const presses = ref(0);
const saved = ref(false);
let calm: number | undefined;
let unlisten: (() => void) | undefined;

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

  // The app has one job, so the hotkey is armed as soon as capture is allowed.
  if (info.value.allowed && !info.value.enabled)
    await apply();
});

onUnmounted(() => {
  window.clearInterval(timer);
  window.clearTimeout(calm);
  unlisten?.();
});

window.addEventListener('blur', () => document.body.classList.add('idle'));
window.addEventListener('focus', () => document.body.classList.remove('idle'));

async function apply(): Promise<void> {
  try {
    await invoke('select_league', { league: league.value });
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
.tome { height: 100%; display: flex; justify-content: center; animation: hover 6s ease-in-out infinite alternate; }
/* The painting has a near-black backdrop: fade its edges into the window. */
.tome img {
  height: 100%;
  width: auto;
  max-width: 100%;
  aspect-ratio: 1;
  mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent), linear-gradient(transparent, #000 10%, #000 88%, transparent);
  mask-composite: intersect;
}
@keyframes hover { from { translate: 0 -3px; } to { translate: 0 4px; } }
.idle .tome { animation-play-state: paused; }

h1 {
  margin: 0;
  font: 34px/1.1 'Alegreya SC', serif;
  letter-spacing: 0.08em;
  color: var(--steel-light);
  text-shadow: 0 0 18px rgb(80 170 255 / 65%), 0 2px 0 #000;
}
.checker .subtitle { margin: 2px 0 14px; color: var(--steel); letter-spacing: 0.18em; text-transform: uppercase; font-size: 11px; }

.plate {
  position: relative;
  padding: 14px 16px;
  background: linear-gradient(160deg, rgb(30 41 62 / 92%), rgb(9 13 23 / 94%));
  border: 1px solid var(--steel);
  box-shadow: inset 0 1px 0 rgb(195 211 230 / 35%), inset 0 0 0 4px var(--night), inset 0 0 0 5px #334460, 0 10px 30px rgb(0 0 0 / 60%);
}
.plate::before, .plate::after {
  content: '';
  position: absolute;
  width: 20px;
  height: 20px;
  background: linear-gradient(135deg, var(--steel-light), #52668a 55%, #243049);
  clip-path: polygon(0 0, 100% 0, 35% 35%, 0 100%);
}
.plate::before { top: -3px; left: -3px; }
.plate::after { bottom: -3px; right: -3px; rotate: 180deg; }

.keys { display: flex; justify-content: center; align-items: center; gap: 10px; }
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
.checker label { display: flex; align-items: center; gap: 8px; margin-top: 12px; color: var(--steel); }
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
.checker .price { color: var(--frost); margin-bottom: 0; }
.checker .price.late { color: var(--steel); }
.checker .status { color: var(--steel); font-size: 12px; min-height: 1.45em; }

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
[data-scan='pressed'] .plate { border-color: var(--frost); }
[data-scan='found'] .relic { animation: found 0.9s ease-out; }
@keyframes found { 25% { filter: brightness(2.2) drop-shadow(0 0 34px var(--frost)); scale: 1.12; } }
[data-scan='found'] .plate { border-color: var(--frost); box-shadow: 0 0 28px rgb(127 227 255 / 70%), inset 0 0 20px rgb(127 227 255 / 30%); }
[data-scan='failed'] .relic, [data-scan='failed'] .plate { animation: shake 0.45s; }
[data-scan='failed'] .plate, [data-scan='failed'] .status { border-color: #ff7a8a; color: #ffb0ba; }
@keyframes shake { 20%, 60% { translate: -9px 0; } 40%, 80% { translate: 9px 0; } }

.checker button { transition: scale 0.08s, filter 0.15s; }
.checker button:hover, .checker input:hover { filter: brightness(1.35); border-color: var(--frost); }
.checker button:active { scale: 0.94; }
.checker label.saved input { animation: saved 0.9s ease-out; }
@keyframes saved { 30% { border-color: var(--frost); box-shadow: 0 0 22px var(--frost); background: #123049; } }
.ripple { position: fixed; z-index: 9; width: 16px; height: 16px; margin: -8px; border: 2px solid #7fe3ff; border-radius: 50%; pointer-events: none; animation: ripple 0.45s ease-out forwards; }
@keyframes ripple { to { transform: scale(4.5); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .checker *, .ripple { animation-duration: 0.01s !important; animation-iteration-count: 1 !important; } }
</style>
