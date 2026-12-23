<template>
  <button class="button extractor" aria-label="Экстрактор" title="Экстрактор · Ctrl+V" aria-haspopup="dialog" @click="dialog?.showModal()">
    <ClipboardPaste :size="18" /><span>Экстрактор</span>
  </button>
  <dialog ref="dialog" aria-label="Экстрактор предмета" @close="error = ''">
    <h2>Предмет из игры</h2>
    <p>Наведи курсор на предмет в PoE 2 и нажми Ctrl+C. Вставь текст сюда или прямо на сцену.</p>
    <textarea autofocus rows="6" aria-label="Текст предмета" placeholder="Item Class: …" @input="readText"></textarea>
    <p v-if="error" role="alert">{{ error }}</p>
    <small>Разбор на устройстве. Для экипировки точнее работает английский клиент.</small>
    <div class="dialog-actions">
      <button class="button" @click="dialog?.close()">Закрыть</button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { useRuleLibrary } from '../../composables/use-rule-library.ts';
import type { useDropScene } from '../../composables/use-drop-scene.ts';

import { ClipboardPaste } from 'lucide-vue-next';
import { tags } from '#filter/core/studio';
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import { extractItem } from '../../studio/extractor.ts';

const props = defineProps<{ rules: Rule[], library: ReturnType<typeof useRuleLibrary>, scene: ReturnType<typeof useDropScene> }>();
const emit = defineEmits<{ shown: [] }>();
const dialog = ref<HTMLDialogElement>();
const error = ref('');

function inspect(text: string) {
  const { library, scene, rules } = props;
  const item = extractItem(text, rules.flatMap((rule) => tags(rule, 'BaseType')));
  if (!item || !rules.length)
    return false;

  library.chooseCategory('all');
  library.query.value = item.base;
  Object.assign(scene.sample, item.sample);
  scene.testName.value = item.base;
  scene.testDrop.value = true;
  const matched = rules.find((rule) => rule.id === scene.simulation.value?.rule.id);
  const target = matched ?? library.visibleRules.value[0];
  if (target) {
    if (!library.visibleRules.value.includes(target))
      library.query.value = '#' + (rules.indexOf(target) + 1);

    library.selectRule(target, item.base);
  }

  scene.extracted.value = item.title || item.base;
  scene.pasted.value = item;
  emit('shown');
  library.mobilePane.value = 'editor';
  if (dialog.value?.open)
    dialog.value.close();

  void nextTick(() => document.querySelector('.editor')?.scrollTo(0, 0));

  return true;
}

function readText(event: Event) {
  const field = event.target as HTMLTextAreaElement;
  if (inspect(field.value))
    field.value = '';
  else
    error.value = 'Нужен полный текст предмета со строкой «Редкость» или Rarity.';
}

function paste(event: ClipboardEvent) {
  if (event.defaultPrevented)
    return;

  if (document.querySelector('dialog[open]') || (event.target instanceof Element && event.target.closest('textarea, [contenteditable]')))
    return;

  const text = event.clipboardData?.getData('text/plain') ?? '';
  if (text.includes('\n') && inspect(text))
    event.preventDefault();
}

onMounted(() => window.addEventListener('paste', paste));
onUnmounted(() => window.removeEventListener('paste', paste));
</script>

<style scoped>
.extractor { color: var(--accent); background: var(--accent-wash); }
kbd { margin-left: 4px; font-size: 10px; }
p { margin-block: 12px; }
textarea { width: 100%; color: var(--text); background: var(--well); padding: 10px; border-radius: 8px; }
small { color: var(--muted); }
[role=alert] { color: var(--danger); }
@media (max-width: 600px) { kbd { display: none; } }
</style>
