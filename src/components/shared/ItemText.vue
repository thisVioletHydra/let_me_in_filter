<template>
  <span class="item-text"><template v-for="(part, index) in parts" :key="index"><component :is="passive ? 'span' : 'button'" v-if="part.item && ctx" class="item-ref" :title="passive ? part.item : 'Открыть «' + part.item + '» в каталоге'" @click="passive || ctx.open(part.item)"><img v-if="ctx.spriteFor(part.item)" :src="ctx.spriteFor(part.item)" alt="" draggable="false">{{ part.text }}</component><template v-else>{{ part.text }}</template></template></span>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { englishName, nameMatcher } from './item-names.ts';
import { itemContextKey } from './item-context.ts';

// Writes text with item names replaced by an icon chip; a chip opens the item in the catalog.
// The context is provided once by the app root, so no props are passed down.
// Without a provider the text stays plain. Accepts English and Russian names and explicit [[Name]] markers.
// Passive chips are for text that already sits inside a button.
const props = defineProps<{ text: string, passive?: boolean }>();
const ctx = inject(itemContextKey, null);

const parts = computed(() => {
  const known = ctx?.known ?? new Set<string>();
  const matcher = nameMatcher(known);

  return props.text.split(/\[\[(.+?)\]\]/u).flatMap((chunk, index) => {
    if (index % 2) return [{ text: chunk, item: englishName(chunk, known) }];

    if (matcher === undefined) return [{ text: chunk }];

    return chunk.split(matcher).map((piece, pieceIndex) => {
      const item = pieceIndex % 2 ? englishName(piece, known) : undefined;

      return item ? { text: piece, item } : { text: piece };
    });
  }).filter((part) => part.text);
});
</script>

<style scoped>
.item-ref { display: inline-flex; align-items: center; gap: .3em; vertical-align: middle; height: 1.55em; margin: 0 .1em; padding: 0 .55em 0 .25em; border-radius: 999px; border: 1px solid #ffb86b66; background: #3a2a1c; color: #ffe0b9; font: inherit; line-height: 1; white-space: nowrap; }
button.item-ref { cursor: pointer; }
.item-ref img { width: 1.3em; height: 1.3em; object-fit: contain; }
button.item-ref:hover { background: #5a3d22; border-color: #ffb86b; }
</style>
