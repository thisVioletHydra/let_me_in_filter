<template>
  <div class="resources">
    <OmenPanel v-if="!unique" :cls="cls" :on="omens" :wanted="wanted" :fires="fires" :fired="fired" :sprite-for="spriteFor" @toggle="emit('take', $event)" />
    <fieldset v-for="group in groups" :key="group.name" class="supplies" :class="group.kind">
      <legend>{{ group.name }}</legend>
      <p v-if="!group.list.length">{{ group.kind === 'bones' ? 'Для этой базы костей нет.' : 'Для этой базы нет.' }}</p>
      <button v-for="name in group.list" :key="name" type="button" :draggable="!group.off?.[name]" :aria-disabled="Boolean(group.off?.[name]) || undefined" :title="group.off?.[name]" :data-peek-blocked="group.off?.[name]" :data-peek="name" :data-peek-for="cls" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name) }"
        @pointerenter="emit('hover', name)" @pointerleave="emit('hover', '')" @click="group.off?.[name] ? emit('refuse', group.off[name]!) : emit('take', name)" @dblclick="!group.off?.[name] && emit('use', name)" @dragstart="$event.dataTransfer?.setData('text/plain', name)">
        <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" />
      </button>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
// The side column: omens are switched on, bones are picked up and thrown, so they look different (round).
import type { Shelf } from './sim/index.ts';

import { Gem } from 'lucide-vue-next';
import { computed } from 'vue';

import OmenPanel from './OmenPanel.vue';

const props = defineProps<{ cls: string, idols?: Shelf, omens: string[], wanted: string[], fires: string[] | undefined, fired: string[], held: string, bones: Shelf, unique?: boolean, spriteFor: (name: string) => string | undefined }>();
// A unique takes no omens and no bones: nothing is said about them at all.
const groups = computed(() => props.unique ? [] : [
  { ...props.bones, kind: 'bones' },
  ...props.idols ? [{ ...props.idols, kind: 'idols' }] : [],
]);
const emit = defineEmits<{ take: [name: string], use: [name: string], hover: [name: string], refuse: [reason: string] }>();
</script>

<style scoped>
.resources { display: flex; flex-wrap: wrap; align-content: start; align-items: stretch; gap: 8px 6px; min-width: 0; }
.supplies { display: flex; flex-wrap: wrap; align-content: center; gap: 4px; min-width: 0; margin: 0; padding: 2px 6px 6px; border: 1px solid var(--stroke); border-radius: 12px; }
legend { padding: 0 5px; color: var(--muted); font-size: 11px; line-height: 14px; }
p { margin: 0; color: var(--muted); font-size: 12px; line-height: 36px; }
/* Idols take a row of their own, one line high whatever the base. */
.idols { flex: 1 0 100%; flex-wrap: nowrap; }
.idols button { flex: 0 1 34px; height: 34px; border-radius: 9px; }
button { display: grid; place-items: center; width: 36px; height: 36px; min-width: 0; padding: 2px; border: 1px solid var(--stroke); border-radius: 50%; background: var(--card); color: inherit; cursor: grab; }
button[aria-disabled="true"] { opacity: .5; cursor: help; }
button:hover { border-color: #c49b68; }
button.wanted { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-wash); }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
img { width: 100%; height: 100%; object-fit: contain; }
@media (max-width: 800px) { button { width: 44px; height: 44px; } .idols button { flex-basis: 44px; height: 44px; } }
</style>
