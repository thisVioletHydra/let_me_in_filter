<template>
  <main class="checker">
    <div class="smoke" aria-hidden="true"><i></i><i></i><i></i></div>

    <header>
      <TomeArt />
      <h1>Экспедиция</h1>
      <p class="subtitle">Цены рун поверх игры</p>
    </header>

    <section class="plate">
      <template v-if="info.supported && !info.allowed">
        <p>Включите «Экспедиция» в записи экрана и перезапустите программу.</p>
        <button @click="invoke('permission')">Открыть настройки Mac</button>
      </template>
      <template v-else>
        <p class="keys"><kbd>⌥ Option</kbd><span>+</span><kbd>E</kbd></p>
        <p>Откройте <b>Runeshape Combinations</b> и нажмите клавиши.</p>
        <label>Лига <input v-model="league" @change="apply"></label>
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
import { onMounted, onUnmounted, ref } from 'vue';

import TomeArt from './TomeArt.vue';

const info = ref({ supported: false, enabled: false, allowed: false, message: '', snapshot: null as [string, string] | null });
const age = ref(0);
const error = ref('');
const league = ref('Conquerors of Wraeclast');
let timer: number | undefined;

async function refresh(): Promise<void> {
  info.value = await invoke<typeof info.value>('diagnostics');

  if (info.value.snapshot)
    age.value = Math.max(0, Math.floor((Date.now() - Date.parse(info.value.snapshot[1])) / 60_000));
}

onMounted(async () => {
  timer = window.setInterval(refresh, 1500);
  await refresh();

  // The app has one job, so the hotkey is armed as soon as capture is allowed.
  if (info.value.allowed && !info.value.enabled)
    await apply();
});

onUnmounted(() => window.clearInterval(timer));

window.addEventListener('blur', () => document.body.classList.add('idle'));
window.addEventListener('focus', () => document.body.classList.remove('idle'));

async function apply(): Promise<void> {
  try {
    await invoke('select_league', { league: league.value });
    error.value = '';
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
  overflow-x: hidden;
  background: var(--night);
  color: #cfd9e8;
  font: 14px/1.45 'Manrope Variable', system-ui, sans-serif;
  text-align: center;
  user-select: none;
}
.checker {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  box-sizing: border-box;
  padding: 8px 22px 16px;
  background: radial-gradient(120% 70% at 50% 18%, #17294a, #0a1020 55%, var(--night));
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

.tome { display: block; width: 100%; max-width: 290px; margin: 0 auto; filter: drop-shadow(0 12px 22px rgb(0 0 0 / 70%)); }
.tome .eyes { animation: breathe 3.2s ease-in-out infinite alternate; }
.tome .sparks { animation: breathe 2.3s ease-in-out infinite alternate-reverse; }
@keyframes breathe { from { opacity: 0.45; } to { opacity: 1; } }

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
.idle * { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) { .checker * { animation: none !important; } }
</style>
