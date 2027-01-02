<template>
  <button type="button" class="open" aria-haspopup="dialog" @click="dialog?.showModal()"><ClipboardPaste :size="16" /> Вставить вещь</button>
  <VaalUniqueLab :item="active" />
  <dialog ref="dialog" aria-label="Вставить вещь" @click.self="dialog?.close()">
    <div class="window">
      <textarea v-model="text" rows="12" spellcheck="false" placeholder="Вставь название базы или текст вещи на русском или английском (Ctrl+C)" aria-label="Текст вещи" />
      <p v-if="typeof found === 'string'" class="bad">{{ found }}</p>
      <template v-else-if="found">
        <p><b>{{ found.item.name ?? found.item.base.name }}</b> · ilvl {{ found.item.level }} · качество {{ found.item.quality }}% · <template v-if="found.item.name">уникальный, свойств {{ found.item.mods.length }}</template><template v-else>префиксов {{ count('p') }}, суффиксов {{ count('s') }}</template><template v-if="runes"> · {{ runes }}</template></p>
        <p v-if="found.unknown.length" class="bad">Не распознано, в крафт не попадёт: {{ found.unknown.join('; ') }}</p>
      </template>
      <div class="buttons">
        <button v-if="broken" type="button" class="report" @click="report"><component :is="copied ? Check : Copy" :size="16" /> {{ copied ? 'Скопировано' : 'Скопировать проблему' }}</button>
        <button type="button" @click="dialog?.close()">Отмена</button>
        <button type="button" class="take" :disabled="!found || typeof found === 'string'" @click="take">В крафт</button>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// A real item from the market goes into the emulator as it is, to try the next step on it.
import type { Affix, CraftData, Item } from './sim/index.ts';

import { Check, ClipboardPaste, Copy } from 'lucide-vue-next';
import { computed, ref, useTemplateRef, watch } from 'vue';
import { parseItem } from './sim/index.ts';

import VaalUniqueLab from './VaalUniqueLab.vue';
import commit from 'virtual:studio-commit';

const props = defineProps<{ data: CraftData, active?: Item }>();
const emit = defineEmits<{ take: [item: Item] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const text = ref('');
const found = computed(() => text.value.trim() ? parseItem(props.data, text.value) : undefined);
const item = computed(() => typeof found.value === 'object' ? found.value.item : undefined);
const count = (affix: Affix) => item.value?.mods.filter(mod => mod.affix === affix).length;
const runes = computed(() => item.value?.sockets.filter(Boolean).join(', '));

const broken = computed(() => typeof found.value === 'string' || Boolean(found.value?.unknown.length));
const copied = ref(false);
watch(text, () => copied.value = false);

// Everything needed to repeat the case, ready to be pasted into a chat.
async function report(): Promise<void> {
  const result = found.value;
  const read = typeof result === 'object'
    ? [
      `Распознано: ${result.item.base.name}, ilvl ${result.item.level}, качество ${result.item.quality}%`,
      ...result.item.mods.map(mod => `  ${mod.affix === 'p' ? 'префикс' : 'суффикс'}: ${mod.text.replace(/\n/gu, ' / ')}`),
      `Не распознано: ${result.unknown.join('; ')}`,
    ]
    : [result ?? ''];
  await navigator.clipboard.writeText(['Проблема со вставкой вещи в крафт', `Версия сайта: ${commit?.hash ?? 'неизвестна'}`, ...read, '', 'Исходный текст:', text.value.trim()].join('\n'));
  copied.value = true;
}

function take(): void {
  if (item.value === undefined)
    return;

  emit('take', item.value);
  dialog.value?.close();
  text.value = '';
}
</script>

<style scoped>
button, textarea { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 6px 12px; }
button:disabled { opacity: .4; cursor: default; }
.open { display: inline-flex; align-items: center; gap: 6px; flex: none; white-space: nowrap; }
dialog { width: min(560px, calc(100vw - 24px)); max-width: none; margin: auto; padding: 0; border: 1px solid var(--stroke); border-radius: 16px; background: var(--panel); color: var(--text); }
dialog::backdrop { background: #000a; }
.window { display: grid; gap: 8px; padding: 12px; }
textarea { box-sizing: border-box; width: 100%; resize: vertical; padding: 8px 10px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); font-size: 13px; }
p { margin: 0; font-size: 13px; }
.bad { color: #e8956a; }
.buttons { display: flex; justify-content: flex-end; gap: 8px; }
.report { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; }
.take { border-color: var(--accent); background: var(--accent-wash); }
</style>
