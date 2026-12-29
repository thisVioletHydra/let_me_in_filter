<template>
  <div class="resources">
    <OmenPanel :on="omens" :wanted="wanted" :fires="fires" :fired="fired" :sprite-for="spriteFor" @toggle="emit('take', $event)" />
    <div class="bones" role="group" aria-label="Кости">
      <h2>Кости<small>берутся на курсор</small></h2>
      <p v-if="!bones.length">Для этой базы костей нет.</p>
      <div v-else>
        <button v-for="name in bones" :key="name" type="button" draggable="true" :data-peek="name" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name) }"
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

import OmenPanel from './OmenPanel.vue';

defineProps<{ omens: string[], wanted: string[], fires: string[] | undefined, fired: string[], held: string, bones: string[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ take: [name: string], use: [name: string], hover: [name: string] }>();
</script>

<style scoped>
.resources { display: grid; gap: 12px; align-content: start; min-width: 0; }
h2 { display: flex; justify-content: space-between; align-items: baseline; margin: 0 0 6px; font-size: 13px; }
h2 small { color: var(--muted); font-size: 11px; font-weight: 400; }
p { margin: 0; color: var(--muted); font-size: 12px; }
.bones > div { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
button { display: grid; place-items: center; aspect-ratio: 1; padding: 3px; border: 1px solid var(--stroke); border-radius: 50%; background: var(--card); color: inherit; cursor: grab; }
button:hover { border-color: #c49b68; }
button.wanted { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-wash); }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
img { width: 100%; height: 100%; object-fit: contain; }
@container (max-width: 940px) {
  .bones > div { grid-template-columns: repeat(auto-fill, 48px); }
}
</style>
