<template>
  <p v-if="lines.length" class="runed"><ModTerm v-for="line in lines" :key="line.key" :en="line.text" :ru="line.ru" /></p>
  <div v-if="item.sockets.length" class="column" :class="{ pick: augment }" role="group" aria-label="Гнёзда">
    <button v-for="(name, index) in item.sockets" :key="index" type="button" :class="{ filled: name }" :data-peek="name ?? undefined"
      :aria-label="name ?? 'Пустое гнездо'" :title="name ? undefined : 'Пустое гнездо'" @click="press($event, index)" @dragover.prevent @drop.prevent.stop="drop($event, index)">
      <img v-if="name && spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else-if="name" :size="22" />
    </button>
  </div>
</template>

<script setup lang="ts">
// The sockets stand at the edge of the card, as in the game: the augment in hand goes into the one clicked.
import { Gem } from 'lucide-vue-next';
import { computed } from 'vue';

import { fits } from '../../studio/crafting-sim/data.ts';
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import type { Item } from '../../studio/crafting-sim/item.ts';
import ModTerm from '../shared/ModTerm.vue';

const props = defineProps<{ data: CraftData, item: Item, held: string, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ put: [name: string, socket: number, keep: boolean] }>();
const augmentOf = (name: string) => props.data.augments.find(entry => entry.name === name);
const augment = computed(() => augmentOf(props.held) !== undefined);
// What the augments give, among the properties of the item.
const lines = computed(() => props.item.sockets.flatMap((name, index) => {
  const effect = name ? augmentOf(name)?.effects.find(entry => fits(entry.on, props.item.base.cls)) : undefined;

  return effect ? [{ key: `${index}-${name}`, text: effect.text, ru: effect.ru ?? effect.text }] : [];
}));
// Anything but an augment passes on to the card under the socket.
function press(event: MouseEvent, index: number): void {
  if (augment.value === false)
    return;
  event.stopPropagation();
  emit('put', props.held, index, event.shiftKey);
}
function drop(event: DragEvent, index: number): void {
  const name = event.dataTransfer?.getData('text/plain') ?? '';
  if (augmentOf(name))
    emit('put', name, index, false);
}
</script>

<style scoped>
/* Side by side: a card with three augments and six properties still fits. */
.runed { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 12px; margin: 2px 0; color: #9fd8ff; font-size: 12px; line-height: 1.3; white-space: pre-line; }
.column { position: absolute; top: 88px; left: 9px; display: grid; gap: 8px; }
button { display: grid; place-items: center; width: 44px; height: 44px; padding: 3px; border: 2px solid #6b5a3d; border-radius: 50%; background: radial-gradient(circle, #05060c 45%, #262130); color: inherit; box-shadow: inset 0 2px 6px #000; cursor: help; }
button.filled { border-color: #b59261; }
img { width: 100%; height: 100%; object-fit: contain; }
.pick button { border-color: var(--accent); cursor: pointer; }
.pick button:hover { box-shadow: 0 0 0 4px var(--accent-wash), 0 0 14px var(--accent); }
</style>
