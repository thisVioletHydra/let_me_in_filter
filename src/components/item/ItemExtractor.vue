<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { useRuleLibrary } from '../../composables/use-rule-library.ts';
import type { useDropScene } from '../../composables/use-drop-scene.ts';

import { tags } from '#filter/core/studio';
import { nextTick, onMounted, onUnmounted } from 'vue';
import { extractItem } from '../../studio/preview/extractor.ts';

const props = defineProps<{ rules: Rule[], library: ReturnType<typeof useRuleLibrary>, scene: ReturnType<typeof useDropScene> }>();
const emit = defineEmits<{ shown: [] }>();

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
  void nextTick(() => document.querySelector('.editor')?.scrollTo(0, 0));

  return true;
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

<template>
  <!-- No button: an item copied in the game is picked up by Ctrl+V anywhere on the page. -->
</template>
