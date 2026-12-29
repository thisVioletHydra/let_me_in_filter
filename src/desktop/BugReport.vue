<template>
  <section class="report" role="dialog" aria-label="У меня баг">
    <textarea v-model="message" aria-label="Что произошло" placeholder="Что произошло?" maxlength="2000" rows="3" />

    <template v-if="preview">
      <p>Issue увидят все: репозиторий на GitHub открытый. Вместе с текстом в нём:</p>
      <pre>{{ preview.said }}
{{ preview.info }}</pre>
      <img v-if="preview.picture" :src="preview.picture" alt="Список наград с последнего сканирования">
      <p v-else>Снимка списка пока нет: откройте список и нажмите горячую клавишу.</p>
      <details>
        <summary>Журнал</summary>
        <pre>{{ preview.log || 'Пусто' }}</pre>
      </details>
    </template>

    <p v-if="result" role="status">{{ result }}</p>

    <footer>
      <button type="button" @click="emit('close')">Закрыть</button>
      <button type="button" :disabled="busy || !preview" @click="submit">Отправить</button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { invoke } from '@tauri-apps/api/core';
import { onMounted, ref } from 'vue';

const emit = defineEmits<{ close: [] }>();
const preview = ref<{ info: string; said: string; log: string; picture: string | null }>();
const message = ref('');
const result = ref('');
const busy = ref(false);

onMounted(async () => (preview.value = await invoke('report_preview')));

async function submit(): Promise<void> {
  busy.value = true;

  // The address holds only the end of the log: the whole report waits in the clipboard.
  const { info, said, log } = preview.value!;
  await navigator.clipboard.writeText(`${message.value}\n\n${said}\n${info}\n\n${log}`).catch(() => {});

  try {
    result.value = await invoke<string>('report_submit', { message: message.value });
  } catch (cause) {
    result.value = String(cause);
  }

  busy.value = false;
}
</script>

<style>
.report { position: absolute; z-index: 3; inset: 0; display: flex; flex-direction: column; gap: 8px; box-sizing: border-box; padding: 12px; overflow-y: auto; text-align: left; font-size: 12px; background: var(--night); }
.checker .report p { margin: 0; }
.report textarea { flex: none; resize: none; padding: 8px; font: inherit; color: #eaf2ff; background: #070b14; border: 1px solid #4a5d82; border-radius: 4px; user-select: text; }
.report pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--steel-light); }
.report details pre { max-height: 140px; overflow-y: auto; font-size: 10px; }
.report img { flex: none; max-width: 100%; max-height: 220px; object-fit: contain; object-position: left; }
.report footer { display: flex; justify-content: space-between; margin-top: auto; }
</style>
