<template>
  <HoverCard>
    <span class="origins">
      <span v-for="entry in entries" :key="entry.name" class="pip" :aria-label="entry.name">
        <img v-if="entry.art" :src="entry.art" alt="" draggable="false"><component :is="entry.icon" v-else :size="14" />
      </span>
    </span>
    <template #card>
      <p v-for="entry in entries" :key="entry.name">
        <img v-if="entry.art" :src="entry.art" alt=""><component :is="entry.icon" v-else :size="26" />
        <span><b>{{ entry.name }}</b><small v-if="entry.note">{{ entry.note }}</small></span>
      </p>
    </template>
  </HoverCard>
</template>

<script setup lang="ts">
// Small pictures of what a line was made with.
import type { Mod } from './sim/index.ts';

import { Gem, Sparkle } from 'lucide-vue-next';
import { computed } from 'vue';
import { genesisTree, manualOrigin, originsOf } from './sim/index.ts';

import genesisArt from './assets/genesis-tree.webp';
import HoverCard from './HoverCard.vue';

const props = defineProps<{ mod: Mod, spriteFor: (name: string) => string | undefined }>();
// A source that is not a single item borrows the picture of its kind.
const stands: Record<string, { art?: string, note: string }> = {
  [genesisTree]: { note: 'Breach' },
  Desecrated: { art: 'Preserved Collarbone', note: 'Кость Бездны' },
  Fractured: { art: 'Fracturing Orb', note: 'Расколото: не изменить' },
  [manualOrigin]: { note: 'Тестовое свойство добавлено вручную, без броска валюты.' },
  Crafted: { note: 'Эссенция или сплав' },
};
const entries = computed(() => originsOf(props.mod).map((name) => {
  const stand = stands[name];

  return { name, note: stand?.note, art: name === genesisTree ? genesisArt : props.spriteFor(stand?.art ?? name), icon: name === 'Crafted' ? Gem : Sparkle };
}));
</script>

<style scoped>
.origins { display: flex; gap: 1px; align-items: center; justify-content: flex-end; min-height: 17px; }
.pip { display: grid; place-items: center; width: 17px; height: 17px; color: #ff8a98; }
.pip img { width: 100%; height: 100%; object-fit: contain; }
p { display: flex; align-items: center; gap: 10px; margin: 0; white-space: nowrap; }
p + p { margin-top: 8px; }
p img { width: 30px; height: 30px; object-fit: contain; }
p > span { display: grid; }
small { color: var(--muted); }
</style>
