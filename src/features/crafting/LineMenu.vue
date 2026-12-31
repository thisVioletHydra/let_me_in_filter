<template>
  <div ref="menu" class="line-menu" popover="manual" role="menu" :style="place">
    <button type="button" role="menuitem" @click="remove"><Trash2 :size="14" /> Удалить строку</button>
  </div>
</template>

<script setup lang="ts">
// A correction by hand, not a craft: by the right button on a line of the card, or a long press.
import type { Mod } from './sim/index.ts';

import { Trash2 } from 'lucide-vue-next';
import { nextTick, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue';

const emit = defineEmits<{ remove: [mod: Mod] }>();
const menu = useTemplateRef<HTMLElement>('menu');
const place = ref<Record<string, string>>({});
const line = shallowRef<Mod>();

function close(): void {
  menu.value?.hidePopover();
  window.removeEventListener('pointerdown', away, true);
  window.removeEventListener('keydown', escape, true);
  window.removeEventListener('scroll', close, true);
}
function away(event: PointerEvent): void {
  if (!(event.target instanceof Node) || menu.value?.contains(event.target) === false)
    close();
}
function escape(event: KeyboardEvent): void {
  if (event.key === 'Escape')
    close();
}
async function open(mod: Mod, x: number, y: number): Promise<void> {
  line.value = mod;
  menu.value?.showPopover();
  await nextTick();
  const { offsetWidth: width, offsetHeight: height } = menu.value!;
  place.value = { left: `${Math.min(x, window.innerWidth - width - 8)}px`, top: `${Math.min(y, window.innerHeight - height - 8)}px` };
  window.addEventListener('pointerdown', away, true);
  window.addEventListener('keydown', escape, true);
  window.addEventListener('scroll', close, true);
}
function remove(): void {
  close();
  if (line.value)
    emit('remove', line.value);
}

// A finger has no right button: it holds the line for half a second.
let timer: number | undefined;
const release = () => window.clearTimeout(timer);
function press(event: PointerEvent, mod: Mod): void {
  if (event.pointerType !== 'touch')
    return;

  release();
  const { clientX, clientY } = event;
  timer = window.setTimeout(() => void open(mod, clientX, clientY), 500);
}
onBeforeUnmount(() => {
  release();
  close();
});
defineExpose({ open, press, release });
</script>

<style scoped>
.line-menu { position: fixed; inset: auto; margin: 0; padding: 4px; border: 1px solid var(--line-hover); border-radius: 6px; background: var(--canvas); box-shadow: 0 10px 28px #0009; }
button { display: flex; align-items: center; gap: 8px; padding: 6px 12px; border: 0; border-radius: 4px; background: transparent; color: #ff8a8a; font: inherit; font-size: 13px; cursor: pointer; }
button:hover, button:focus-visible { background: #ff5a5a22; }
</style>
