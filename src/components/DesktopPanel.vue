<template>
  <button class="button" @click="open">Expedition</button>
  <dialog ref="panel" class="desktop-panel">
    <h2>Expedition · Runeshape Combinations</h2>
    <template v-if="supported">
      <p>Ctrl + Shift + E в игре читает один кадр окна PoE 2 локально. На poe.ninja уходит только запрос цен по лиге и категории.</p>
      <label>Лига <input v-model="league"></label>
      <button class="button" @click="apply">Включить до выхода</button>
    </template>
    <p role="status">{{ status }}</p>
    <form method="dialog"><button class="button">Закрыть</button></form>
  </dialog>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { ref } from 'vue';

const panel = ref<HTMLDialogElement>();
const status = ref('');
const league = ref('Conquerors of Wraeclast');
const supported = ref(false);

async function open(): Promise<void> {
  panel.value?.showModal();
  const info = await invoke<{ supported: boolean, message: string }>('diagnostics');

  status.value = info.message;
  supported.value = info.supported;
}

async function apply(): Promise<void> {
  try {
    await invoke('select_league', { league: league.value });
    status.value = 'Включено. После сканирования откройте эту панель снова для просмотра результата.';
  } catch (error) {
    status.value = String(error);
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
.desktop-panel p { margin: 16px 0; }
.desktop-panel input { padding: 6px; margin-right: 8px; }
</style>
