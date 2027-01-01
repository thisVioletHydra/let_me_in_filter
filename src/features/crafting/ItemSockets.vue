<template>
  <p v-if="part === 'lines' && lines.length" class="runed"><ModTerm v-for="line in lines" :key="line.key" :en="line.text" :ru="line.ru" /></p>
  <div v-if="part === 'row' && item.sockets.length" class="row" :class="{ pick: augment }" role="group" aria-label="Гнёзда">
    <button v-for="(name, index) in item.sockets" :key="index" type="button" :class="{ filled: name, sealed: isBound(name) }" :data-peek="held ? undefined : name ?? undefined" :data-peek-for="item.base.cls"
      :aria-label="name ?? 'Пустое гнездо'" :aria-description="isBound(name) ? boundNotice : undefined" :title="isBound(name) ? boundNotice : name || held ? undefined : 'Пустое гнездо'" @click="press($event, index)" @dragover.prevent @drop.prevent="drop($event, index)">
      <img v-if="name && spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else-if="name" :size="22" /><span v-if="isBound(name)" class="seal" aria-hidden="true"><LockKeyhole :size="11" /></span>
    </button>
  </div>
</template>

<script setup lang="ts">
// The sockets stand in a row at the foot of the card, and what they give among the words: the augment in hand goes into the one clicked.
import type { CraftData, Item } from './sim/index.ts';

import { Gem, LockKeyhole } from 'lucide-vue-next';
import { computed } from 'vue';
import { boundNotice, effectIn, isBound } from './sim/index.ts';

import ModTerm from '#shared/components/ModTerm.vue';

const props = defineProps<{ part: 'lines' | 'row', data: CraftData, item: Item, held: string, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ put: [name: string, socket: number, keep: boolean] }>();
const augmentOf = (name: string) => props.data.augments.find(entry => entry.name === name);
const augment = computed(() => augmentOf(props.held) !== undefined);
// What the augments give, among the properties of the item.
const lines = computed(() => props.item.sockets.flatMap((name, index) => {
  const effect = name ? effectIn(props.item, augmentOf(name)) : undefined;

  return effect ? [{ key: `${index}-${name}`, ...effect }] : [];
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
  // Normal currency continues to the workspace's drop handler, just like a click.
  if (augmentOf(name)) {
    event.stopPropagation();
    emit('put', name, index, false);
  }
}
</script>

<style scoped>
/* Side by side: a card with three augments and six properties still fits. */
.runed { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 12px; margin: 1px 0; color: #9fd8ff; font-size: 11.5px; line-height: 1.25; white-space: pre-line; }
/* At the very foot of the card, the lines about the craft stand above it; seven of them fit a phone. */
.row { position: absolute; bottom: 10px; left: 0; right: 0; display: flex; justify-content: center; gap: 6px; pointer-events: none; }
.row button { pointer-events: auto; }
button { position: relative; display: grid; place-items: center; width: 40px; height: 40px; padding: 3px; border: 2px solid #6b5a3d; border-radius: 50%; background: radial-gradient(circle, #05060c 45%, #262130); color: inherit; box-shadow: inset 0 2px 6px #000; cursor: help; }
button.filled { border-color: #b59261; }
img { width: 100%; height: 100%; object-fit: contain; }
.pick button { border-color: var(--accent); cursor: pointer; }
.pick button:hover { box-shadow: 0 0 0 4px var(--accent-wash), 0 0 14px var(--accent); }
button.sealed, .pick button.sealed { border-color: #d0a56d; cursor: not-allowed; }
.pick button.sealed:hover { box-shadow: inset 0 2px 6px #000; }
.seal { position: absolute; bottom: -3px; right: -3px; display: grid; place-items: center; width: 17px; height: 17px; border: 1px solid #d0a56d; border-radius: 50%; background: var(--panel-raised); color: #e3c394; }
</style>
