<template>
  <div class="paste">
    <textarea ref="field" v-model="raw" rows="2" aria-label="Текст кольца из игры" placeholder="Вставь кольцо из игры · Ctrl / ⌘ + V · RU или EN" @input="notice = ''; last = undefined; pending = false" />
    <button :disabled="!raw.trim()" @click="read(raw)">Распознать</button>
  </div>
  <p role="status">{{ notice }}</p>
  <details v-if="last?.unmatched.length">
    <summary>Не распознано строк · {{ last.unmatched.length }}</summary>
    <div v-for="(line, index) in last.unmatched" :key="index">{{ line }}</div>
  </details>
  <button v-if="pending && last" @click="accept(last)">Применить только распознанные · {{ last.found.length }}</button>
</template>

<script setup lang="ts">
import type { Mod } from '../../studio/rings/kulemak.ts';

import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { parseKulemak } from '../../studio/rings/kulemak-import.ts';

const emit = defineEmits<{ import: [mods: Mod[], rolls: Map<number, string[]>, partial: boolean] }>();
const field = ref<HTMLTextAreaElement>();
const raw = ref('');
const last = shallowRef<ReturnType<typeof parseKulemak>>();
const pending = ref(false);
const notice = ref('');

function accept(result: ReturnType<typeof parseKulemak>) {
  pending.value = false;
  emit('import', result.found, result.rolls, result.unmatched.length > 0);
  notice.value = 'Загружено свойств · ' + result.found.length + ' из 4. Баллы учитывают сочетание, без поправки на роллы.';
}

function read(text: string) {
  raw.value = text.slice(0, 16000);
  const result = parseKulemak(raw.value);
  last.value = result;
  pending.value = false;
  if (result.message) {
    notice.value = result.message;

    return;
  }

  if (result.unmatched.length) {
    pending.value = true;
    notice.value = 'Проверь неизвестные строки. Текущее кольцо пока не изменено.';

    return;
  }

  accept(result);
}

function paste(event: ClipboardEvent) {
  if (event.defaultPrevented)
    return;

  const text = event.clipboardData?.getData('text/plain');
  if (!text || !field.value?.getClientRects().length || document.querySelector('dialog[open]'))
    return;

  if (event.target !== field.value && !/^(Grip of Kulemak|Хватка Кулемака)\s*$/imu.test(text))
    return;

  event.preventDefault();
  read(text);
}

onMounted(() => window.addEventListener('paste', paste, true));
onBeforeUnmount(() => window.removeEventListener('paste', paste, true));
</script>

<style scoped>
.paste { margin-top: 12px; display: flex; gap: 8px; }
textarea, button { color: inherit; background: var(--panel-raised); border: 1px solid var(--line); border-radius: 9px; padding: 9px; font: inherit; }
textarea { flex: 1; min-width: 0; resize: vertical; }
textarea::placeholder { color: var(--muted); }
button { cursor: pointer; background: var(--accent-solid); }
button:disabled { opacity: .55; }
p, details { margin: 6px 0; color: var(--muted); overflow-wrap: anywhere; }
summary { cursor: pointer; color: #ffd29b; }
</style>
