<template>
  <button class="button" @click="open">{{ info.enabled ? 'Цены · ⌥ E' : 'Expedition' }}</button>
  <dialog ref="panel" class="desktop-panel" aria-labelledby="price-title" @close="stop">
    <h2 id="price-title">Цены поверх игры</h2>
    <template v-if="info.supported">
      <p>В PoE 2 откройте <b>Runeshape Combinations</b> на английском и нажмите <kbd>⌥ Option</kbd> + <kbd>E</kbd> (русская У).</p>
      <p>Цены появятся справа от распознанных наград на 8 секунд. Лучшая получит золотую рамку.</p>
      <section v-if="!info.allowed">
        <strong>Нужен доступ к записи экрана</strong>
        <p>В настройках Mac включите Loot Studio. Если macOS предложит перезапуск, сначала сохраните фильтр.</p>
        <button class="button" @click="invoke('permission')">Открыть настройки Mac</button>
      </section>
      <section v-else>
        <strong>{{ info.enabled ? 'Включено до выхода из Loot Studio' : 'Доступ к экрану разрешён' }}</strong>
        <label>Лига <input v-model="league"></label>
        <button class="button" @click="apply">{{ info.enabled ? 'Применить лигу' : 'Включить цены' }}</button>
      </section>
      <p>Одно нажатие — один снимок окна игры. Снимок остаётся на Mac. Для цен запрашиваем данные лиги на poe.ninja.</p>
      <button class="button" @click="invoke('preview')">Проверить оверлей без снимка</button>
    </template>
    <p role="status">{{ error || info.message }}</p>
    <form method="dialog"><button class="button">Закрыть</button></form>
  </dialog>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { ref } from 'vue';

const panel = ref<HTMLDialogElement>();
const info = ref({ supported: false, enabled: false, allowed: false, message: '' });
const error = ref('');
const league = ref('Conquerors of Wraeclast');
let timer: number | undefined;

async function refresh(): Promise<void> {
  info.value = await invoke<typeof info.value>('diagnostics');
}

async function open(): Promise<void> {
  await refresh();
  panel.value?.showModal();
  timer = window.setInterval(refresh, 1500);
}

function stop(): void {
  window.clearInterval(timer);
}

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

<style scoped>
.desktop-panel {
  max-width: min(90vw, 480px);
  padding: 24px;
  background: #171a24;
  color: #eee;
  border: 1px solid #84693b;
  border-radius: 12px;
  line-height: 1.5;
}
.desktop-panel p { margin: 14px 0; }
.desktop-panel section { background: #242937; padding: 16px; border-radius: 10px; }
.desktop-panel strong, .desktop-panel kbd { color: #ffda89; }
.desktop-panel label { display: block; margin: 12px 0; }
.desktop-panel input { padding: 6px; }
</style>
