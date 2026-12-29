<template>
  <div class="board" :class="{ roomy }">
    <div class="chips" role="group" aria-label="Что применить">
      <button v-for="entry in tabbed" :key="entry.name" type="button" :aria-pressed="opened === entry.name" :class="{ wanted: entry.list.some(name => wanted.includes(name)) }" @click="tab = entry.name">{{ entry.name }}</button>
    </div>
    <input v-model="query" type="search" data-update-kept placeholder="Найти…" aria-label="Поиск валюты">
    <div v-for="section in sections" :key="section.name" class="section" :class="section.kind">
      <div v-if="section.chips" class="chips small" role="group" aria-label="Вставки">
        <button v-for="entry in section.chips" :key="entry.name" type="button" :aria-pressed="section.name === entry.name" :class="{ wanted: entry.list.some(name => wanted.includes(name)) }" @click="tab = entry.name">{{ entry.name }}</button>
      </div>
      <h2 v-else-if="roomy && section.kind !== 'named'">{{ section.name }}</h2>
      <p v-if="!section.list.length">{{ query ? 'Не найдено.' : 'Для этой базы нет.' }}</p>
      <div v-else class="grid">
        <button v-for="name in section.list" :key="name" type="button" draggable="true" :data-peek="name" :data-peek-for="cls" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name) }"
          @pointerenter="emit('hover', name)" @pointerleave="emit('hover', '')" @click="emit('take', name)" @dblclick="emit('use', name)" @dragstart="$event.dataTransfer?.setData('text/plain', name)">
          <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" /><span v-if="section.kind === 'named'" class="term">{{ name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// The currency in the middle. A small window has tabs, a large one shows every group at once.
import { Gem } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

import { socketNames } from '../../studio/crafting-sim/shelf.ts';

import type { Shelf } from '../../studio/crafting-sim/shelf.ts';

const props = defineProps<{ cls: string, shelves: Shelf[], extra: string[], roomy: boolean, held: string, wanted: string[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ take: [name: string], use: [name: string], hover: [name: string] }>();
const tab = defineModel<string>('tab', { required: true });
const query = defineModel<string>('query', { required: true });

// A large window keeps the socketables and, at the bottom, quality in sight below the two big groups.
const below = ['Качество', ...socketNames];
const socket = ref('Руны');
watch(tab, (name) => {
  if (socketNames.includes(name))
    socket.value = name;
}, { immediate: true });
const tabbed = computed(() => props.roomy ? props.shelves.filter(entry => !below.includes(entry.name)) : props.shelves);
const opened = computed(() => tabbed.value.some(entry => entry.name === tab.value) ? tab.value : 'Сферы');
const sections = computed(() => {
  const text = query.value.trim().toLowerCase();
  const found = (list: string[]) => list.filter(name => name.toLowerCase().includes(text));
  if (props.roomy) {
    const top = text ? found(tabbed.value.flatMap(entry => entry.list)) : tabbed.value.find(entry => entry.name === opened.value)!.list;

    const sockets = props.shelves.filter(entry => socketNames.includes(entry.name));
    const shown = sockets.find(entry => entry.name === socket.value) ?? sockets[0]!;
    const quality = props.shelves.find(entry => entry.name === 'Качество')!;

    return [
      { name: opened.value, kind: 'named', list: top },
      { name: shown.name, kind: 'icons rest', chips: sockets, list: found(text ? sockets.flatMap(entry => entry.list) : shown.list) },
      { name: quality.name, kind: 'icons', list: found(quality.list) },
    ];
  }
  // The search of the tabbed view looks everywhere, the side column included.
  const list = text ? found([...props.shelves.flatMap(entry => entry.list), ...props.extra]) : props.shelves.find(entry => entry.name === tab.value)?.list ?? [];

  return [{ name: tab.value, kind: 'named', list, chips: undefined }];
});
</script>

<style scoped>
.board { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; }
button, input { font: inherit; color: inherit; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); }
button { cursor: pointer; padding: 6px 12px; }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
.chips button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
input { min-width: 0; padding: 7px 10px; flex: none; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.small { gap: 6px; margin-bottom: 6px; }
.small button { padding: 3px 10px; font-size: 12.5px; }
h2 { margin: 0 0 4px; font-size: 13px; }
p { margin: 0; color: var(--muted); font-size: 12px; }
.grid { display: grid; align-content: start; gap: 6px; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
.grid button { display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 3px 8px; text-align: left; font-size: 12.5px; line-height: 1.25; }
.grid button:not([aria-pressed="true"]) { background: linear-gradient(115deg, #252b42, var(--card) 68%); }
.grid button:hover { border-color: #c49b68; }
.grid button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.grid img { flex: none; width: 26px; height: 26px; object-fit: contain; filter: drop-shadow(0 2px 3px #0009); }
.grid svg { flex: none; }
/* A cut row fades out instead of ending mid tile. */
.board:not(.roomy) .grid { height: clamp(340px, 100dvh - 260px, 640px); overflow: auto; padding-bottom: 22px; mask-image: linear-gradient(#000 calc(100% - 30px), transparent); }
/* The same height on either tab, so what lies below does not jump. */
.roomy .named { height: 272px; flex: none; overflow: auto; scrollbar-width: thin; }
.roomy .named .grid { grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 4px; }
.roomy .named .grid button { min-height: 34px; padding: 1px 6px; font-size: 12px; line-height: 1.15; }
.icons .grid { grid-auto-rows: max-content; grid-template-columns: repeat(auto-fill, minmax(34px, 1fr)); gap: 4px; }
.icons .grid button { justify-content: center; aspect-ratio: 1; min-height: 0; padding: 2px; border-radius: 10px; }
.icons .grid img { width: 100%; height: 100%; }
/* Runes are many: they take the height that is left and scroll inside it. */
.roomy .rest { display: flex; flex: 1; flex-direction: column; min-height: 96px; }
.roomy .rest .grid { flex: 1; min-height: 0; overflow: auto; padding-bottom: 14px; scrollbar-width: thin; mask-image: linear-gradient(#000 calc(100% - 20px), transparent); }
</style>
