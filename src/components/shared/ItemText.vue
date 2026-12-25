<template>
  <span class="item-text"><template v-for="(part, index) in parts" :key="index"><ModTerm v-if="part.mod" :en="part.text" :ru="part.mod" /><component :is="passive ? 'span' : 'button'" v-else-if="part.item && ctx" class="item-ref" :aria-label="passive ? undefined : 'Открыть «' + part.item + '» в каталоге'" :aria-describedby="peek?.name === part.item ? peekId : undefined" @click="choose(part.item, $event)" @pointerenter="enter(part.item, $event)" @pointerleave="leave" @pointerdown="press(part.item, $event)" @pointerup="release" @pointercancel="release" @focus="focus(part.item, $event)" @blur="hidePeek" @contextmenu="menu"><img v-if="ctx.spriteFor(part.item)" :src="ctx.spriteFor(part.item)" alt="" draggable="false">{{ part.text }}</component><template v-else>{{ part.text }}</template></template></span>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount } from 'vue';
import modTerms from '../../data/mod-terms.json';
import { englishName, nameMatcher } from './item-names.ts';
import { itemContextKey } from './item-context.ts';
import { hidePeek, peek, peekId, showPeek } from './item-peek.ts';

import ModTerm from './ModTerm.vue';

// Writes text with item names replaced by an icon chip; a chip opens the item in the catalog.
// The context is provided once by the app root, so no props are passed down.
// Without a provider the text stays plain. Accepts English and Russian names and explicit [[Name]] markers.
// Passive chips are for text that already sits inside a button.
const props = defineProps<{ text: string, passive?: boolean }>();
const ctx = inject(itemContextKey, null);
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

  return props.text.split(/\{\{(.+?)\}\}/u)
    .flatMap((chunk, index): Part[] => index % 2 ? [{ text: chunk, mod: mods[chunk] }] : items(chunk))
    .filter((part) => part.text);
});

// A mouse shows the mini card on hover, a finger on a long press; a tap or click still opens the catalog.
const longPress = 450;
let timer: number | undefined;
let held = false;

function enter(name: string, event: PointerEvent): void {
  if (event.pointerType !== 'touch')
    showPeek(name, event.currentTarget);
}

function leave(event: PointerEvent): void {
  release();
  if (event.pointerType !== 'touch')
    hidePeek();
}

function press(name: string, event: PointerEvent): void {
  held = false;
  if (event.pointerType !== 'touch')
    return;

  const anchor = event.currentTarget;
  timer = window.setTimeout(() => {
    held = true;
    showPeek(name, anchor);
  }, longPress);
}

function release(): void {
  window.clearTimeout(timer);
}

// Only keyboard focus: a click or tap focuses the button too.
function focus(name: string, event: FocusEvent): void {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible'))
    showPeek(name, event.target);
}

function menu(event: Event): void {
  if (held)
    event.preventDefault();
}

function choose(name: string, event: Event): void {
  // The click that ends a long press only leaves the card open.
  if (held) {
    held = false;
    event.preventDefault();
    event.stopPropagation();

    return;
  }

  if (props.passive)
    return;

  hidePeek();
  ctx?.open(name);
}

onBeforeUnmount(() => {
  release();
  if (peek.value && !peek.value.anchor.isConnected)
    hidePeek();
});
</script>

<style scoped>
/* A quiet inline mention: the icon and the name at the size of the surrounding text, no pill. */
.item-ref { display: inline; margin: 0; padding: 0; border: 0; border-radius: 4px; background: none; color: #f3e3c8; font: inherit; line-height: inherit; white-space: nowrap; -webkit-touch-callout: none; }
@media (pointer: coarse) { .item-ref { user-select: none; -webkit-user-select: none; } }
button.item-ref { cursor: pointer; }
.item-ref img { width: 1.15em; height: 1.15em; margin-right: .2em; object-fit: contain; vertical-align: -.22em; }
button.item-ref:hover { background: none; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 540px) { .item-ref { white-space: normal; } }
</style>
