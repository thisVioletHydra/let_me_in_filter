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
        <p v-if="info.snapshot">
          {{ info.snapshot[0] }} · прайс {{ age }} мин назад
          <strong v-if="age > 30"> · обновление задерживается</strong>
        </p>
        <p v-else-if="info.enabled">Ожидаем прайс Loot Studio…</p>
      </section>
      <p>Одно нажатие — один снимок окна игры. Снимок остаётся на Mac. Цены берём из общего прайса Loot Studio. Проверяем обновления в фоне каждые 30 минут.</p>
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
