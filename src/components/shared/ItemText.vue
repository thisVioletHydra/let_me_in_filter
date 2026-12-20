<template>
  <span class="item-text"><template v-for="(part, index) in parts" :key="index"><button v-if="part.item" class="item-ref" :title="'Открыть «' + part.item + '» в каталоге'" @click="emit('open', part.item)"><img v-if="spriteFor(part.item)" :src="spriteFor(part.item)" alt="" draggable="false">{{ part.text }}</button><template v-else>{{ part.text }}</template></template></span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { englishName, nameMatcher } from './item-names.ts';

// Writes text with item names replaced by an icon chip; a chip opens the item in the catalog.
// Accepts English and Russian names, and explicit [[Name]] markers for names the matcher should not guess.
const props = defineProps<{
  text: string,
  known: Set<string>,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ open: [name: string] }>();

const parts = computed(() => {
  const matcher = nameMatcher(props.known);
  return props.text.split(/\[\[(.+?)\]\]/u).flatMap((chunk, index) => {
    if (index % 2) return [{ text: chunk, item: englishName(chunk, props.known) }];
    if (matcher === undefined) return [{ text: chunk }];
    return chunk.split(matcher).map((piece, pieceIndex) => {
      const item = pieceIndex % 2 ? englishName(piece, props.known) : undefined;
      return item ? { text: piece, item } : { text: piece };
    });
  }).filter((part) => part.text);
});
</script>

<style scoped>
.item-ref { display: inline-flex; align-items: center; gap: 6px; margin: 1px 2px; padding: 1px 10px 1px 4px; border-radius: 999px; border: 1px solid #ffb86b66; background: #3a2a1c; color: #ffe0b9; font: inherit; cursor: pointer; }
.item-ref img { width: 22px; height: 22px; object-fit: contain; }
.item-ref:hover { background: #5a3d22; border-color: #ffb86b; }
</style>
