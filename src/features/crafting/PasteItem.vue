<template>
  <button type="button" class="open" aria-haspopup="dialog" @click="dialog?.showModal()"><ClipboardPaste :size="16" /> Вставить вещь</button>
  <dialog ref="dialog" aria-label="Вставить вещь" @click.self="dialog?.close()">
    <div class="window">
      <textarea v-model="text" rows="12" spellcheck="false" placeholder="Вставь текст вещи: с сайта торговли или из игры (Ctrl+C)" aria-label="Текст вещи" />
      <p v-if="typeof found === 'string'" class="bad">{{ found }}</p>
      <template v-else-if="found">
        <p><b>{{ found.item.base.name }}</b> · ilvl {{ found.item.level }} · качество {{ found.item.quality }}% · префиксов {{ count('p') }}, суффиксов {{ count('s') }}<template v-if="runes"> · {{ runes }}</template></p>
        <p v-if="found.unknown.length" class="bad">Не распознано, в крафт не попадёт: {{ found.unknown.join('; ') }}</p>
      </template>
      <div class="buttons">
        <button type="button" @click="dialog?.close()">Отмена</button>
        <button type="button" class="take" :disabled="!found || typeof found === 'string'" @click="take">В крафт</button>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// A real item from the market goes into the emulator as it is, to try the next step on it.
import { ClipboardPaste } from 'lucide-vue-next';
import { computed, ref, useTemplateRef } from 'vue';

import type { CraftData } from './sim/data.ts';
import type { Affix } from './sim/data.ts';
import type { Item } from './sim/item.ts';
import { parseItem } from './sim/paste.ts';

const props = defineProps<{ data: CraftData }>();
const emit = defineEmits<{ take: [item: Item] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const text = ref('');
const found = computed(() => text.value.trim() ? parseItem(props.data, text.value) : undefined);
const item = computed(() => typeof found.value === 'object' ? found.value.item : undefined);
const count = (affix: Affix) => item.value?.mods.filter(mod => mod.affix === affix).length;
const runes = computed(() => item.value?.sockets.filter(Boolean).join(', '));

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
.take { border-color: var(--accent); background: var(--accent-wash); }
</style>
