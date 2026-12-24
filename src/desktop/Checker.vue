<template>
  <main class="checker">
    <h1>Цены поверх игры</h1>
    <template v-if="info.supported">
      <p>В PoE 2 откройте <b>Runeshape Combinations</b> на английском и нажмите <kbd>⌥ Option</kbd> + <kbd>E</kbd> (русская У).</p>
      <p>Цены появятся справа от распознанных наград на 8 секунд. Лучшая получит золотую рамку.</p>
      <section v-if="!info.allowed">
        <strong>Нужен доступ к записи экрана</strong>
        <p>В настройках Mac включите Loot Studio. Если macOS предложит перезапустить приложение, согласитесь.</p>
        <button @click="invoke('permission')">Открыть настройки Mac</button>
      </section>
      <section v-else>
        <strong>{{ info.enabled ? 'Включено, пока приложение открыто' : 'Доступ к экрану разрешён' }}</strong>
        <label>Лига <input v-model="league"></label>
        <button @click="apply">{{ info.enabled ? 'Применить лигу' : 'Включить цены' }}</button>
        <p v-if="info.snapshot">
          {{ info.snapshot[0] }} · прайс {{ age }} мин назад
          <strong v-if="age > 30"> · обновление задерживается</strong>
        </p>
        <p v-else-if="info.enabled">Ожидаем прайс Loot Studio…</p>
      </section>
      <p>Пока это окно не закрыто, клавиша работает. Одно нажатие — один снимок окна игры. Снимок остаётся на Mac. Цены берём из общего прайса Loot Studio. Проверяем обновления в фоне каждые 30 минут.</p>
      <button @click="invoke('preview')">Проверить оверлей без снимка</button>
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
.checker h1 { font-size: 20px; margin: 0; }
.checker p { margin: 14px 0; }
.checker section { background: #242937; padding: 16px; border-radius: 10px; }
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
