<template>
  <div class="resources">
    <OmenPanel :on="omens" :wanted="wanted" :fires="fires" :fired="fired" :sprite-for="spriteFor" @toggle="emit('take', $event)" />
    <div v-for="group in groups" :key="group.name" class="supplies" :class="group.kind" role="group" :aria-label="group.name">
      <h2>{{ group.name }}</h2>
      <p v-if="!group.list.length">Для этой базы костей нет.</p>
      <div v-else>
        <button v-for="name in group.list" :key="name" type="button" draggable="true" :data-peek="name" :data-peek-for="cls" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name) }"
          @pointerenter="emit('hover', name)" @pointerleave="emit('hover', '')" @click="emit('take', name)" @dblclick="emit('use', name)" @dragstart="$event.dataTransfer?.setData('text/plain', name)">
          <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// The side column: omens are switched on, bones are picked up and thrown, so they look different (round).
import { Gem } from 'lucide-vue-next';

import { computed } from 'vue';

import OmenPanel from './OmenPanel.vue';

const props = defineProps<{ cls: string, idols: string[], omens: string[], wanted: string[], fires: string[] | undefined, fired: string[], held: string, bones: string[], spriteFor: (name: string) => string | undefined }>();
const groups = computed(() => [
  { name: 'Кости', kind: 'bones', list: props.bones },
  { name: 'Идолы', kind: 'idols', list: props.idols },
].filter(group => group.kind === 'bones' || group.list.length > 0));
const emit = defineEmits<{ take: [name: string], use: [name: string], hover: [name: string] }>();
</script>

<style scoped>
.resources { display: grid; gap: 12px; align-content: start; min-width: 0; }
h2 { display: flex; justify-content: space-between; align-items: baseline; margin: 0 0 6px; font-size: 13px; }
p { margin: 0; color: var(--muted); font-size: 12px; }
.bones > div { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.idols > div { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; max-height: 122px; overflow-y: auto; scrollbar-width: thin; }
.idols button { border-radius: 9px; padding: 2px; min-width: 0; }
@media (max-height: 880px) { .idols > div { max-height: 80px; } }
button { display: grid; place-items: center; aspect-ratio: 1; padding: 3px; border: 1px solid var(--stroke); border-radius: 50%; background: var(--card); color: inherit; cursor: grab; }
button:hover { border-color: #c49b68; }
button.wanted { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-wash); }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
img { width: 100%; height: 100%; object-fit: contain; }
/* A large window has the width for omens on the left, bones and idols beside them. */
.wide { grid-template-columns: 180px minmax(0, 1fr); gap: 10px 14px; }
.wide > :deep(.omens) { grid-row: span 2; grid-template-columns: repeat(4, 42px); gap: 4px; }
.wide .bones > div { grid-template-columns: repeat(auto-fill, 42px); }
.wide .idols > div { max-height: none; grid-template-columns: repeat(auto-fill, minmax(34px, 1fr)); }
@container (max-width: 940px) {
  .bones > div { grid-template-columns: repeat(auto-fill, 48px); }
}
</style>
