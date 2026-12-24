<template>
  <main class="checker">
    <template v-if="info.supported && !info.allowed">
      <p>Включите «Экспедиция» в записи экрана и перезапустите программу.</p>
      <button @click="invoke('permission')">Открыть настройки Mac</button>
    </template>
    <template v-else-if="info.supported">
      <p>Откройте <b>Runeshape Combinations</b> и нажмите <kbd>⌥ Option</kbd> + <kbd>E</kbd>.</p>
      <label>Лига <input v-model="league" @change="apply"></label>
      <p v-if="info.snapshot">
        Прайс {{ age }} мин назад
        <strong v-if="age > 30"> · обновление задерживается</strong>
      </p>
      <p v-else>Ожидаем прайс…</p>
    </template>
    <p role="status">{{ error || info.message }}</p>
  </main>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { onMounted, onUnmounted, ref } from 'vue';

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
:root { color-scheme: dark; }
body {
  margin: 0;
  background: #171a24;
  color: #eee;
  font: 15px/1.5 'Manrope Variable', system-ui, sans-serif;
}
.checker { padding: 20px 24px; }
.checker p { margin: 0 0 12px; }
.checker strong, .checker kbd { color: #ffda89; }
.checker label { display: block; margin: 12px 0; }
.checker input, .checker button {
  font: inherit;
  color: inherit;
  padding: 6px 10px;
  background: #12141c;
  border: 1px solid #84693b;
  border-radius: 6px;
}
.checker button { cursor: pointer; }
</style>
