<template>
  <span class="item-text"><template v-for="(part, index) in parts" :key="index"><ModTerm v-if="part.mod" :en="part.text" :ru="part.mod" /><component :is="passive ? 'span' : 'button'" v-else-if="part.item && ctx" class="item-ref" :aria-label="passive ? undefined : 'Открыть «' + part.item + '» в каталоге'" :data-peek="part.item" @click="passive || ctx.open(part.item)"><img v-if="ctx.spriteFor(part.item)" :src="ctx.spriteFor(part.item)" alt="" draggable="false">{{ part.text }}</component><template v-else>{{ part.text }}</template></template></span>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import modTerms from '../data/mod-terms.json';
import { englishName, nameMatcher } from '../peek/item-names.ts';
import { english } from '../../i18n/locale.ts';
import { translate } from '../../i18n/translate-dom.ts';
import { itemContextKey } from '../peek/item-context.ts';

import ModTerm from './ModTerm.vue';

// Writes text with item names replaced by an icon chip; a chip opens the item in the catalog.
// The context is provided once by the app root, so no props are passed down.
// Without a provider the text stays plain. Accepts English and Russian names and explicit [[Name]] markers.
// Passive chips are for text that already sits inside a button.
const props = defineProps<{ text: string, passive?: boolean }>();
const ctx = inject(itemContextKey, null);
// The English site translates a whole sentence first: chips would cut it into pieces no dictionary knows.
const source = computed(() => english ? translate(props.text) : props.text);
const mods: Record<string, string> = modTerms;

type Part = { text: string, item?: string, mod?: string };

// {{English stat}} is a game property; everything else is searched for item names.
const parts = computed(() => {
  const known = ctx?.known ?? new Set<string>();
  const matcher = nameMatcher(known);
  const items = (text: string): Part[] => text.split(/\[\[(.+?)\]\]/u).flatMap((chunk, index) => {
    if (index % 2) return [{ text: chunk, item: englishName(chunk, known) }];

    if (matcher === undefined) return [{ text: chunk }];

    return chunk.split(matcher).map((piece, pieceIndex) => {
      const item = pieceIndex % 2 ? englishName(piece, known) : undefined;

      return item ? { text: piece, item } : { text: piece };
    });
  });

  return source.value.split(/\{\{(.+?)\}\}/u)
    .flatMap((chunk, index): Part[] => index % 2 ? [{ text: chunk, mod: mods[chunk] }] : items(chunk))
    .filter((part) => part.text);
});
</script>

<style scoped>
/* A quiet inline mention: the icon and the name at the size of the surrounding text, no pill. */
.item-ref { display: inline; margin: 0; padding: 0; border: 0; border-radius: 4px; background: none; color: #f3e3c8; font: inherit; line-height: inherit; white-space: nowrap; }
button.item-ref { cursor: pointer; }
.item-ref img { width: 1.15em; height: 1.15em; margin-right: .2em; object-fit: contain; vertical-align: -.22em; }
button.item-ref:hover { background: none; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 540px) { .item-ref { white-space: normal; } }
</style>
