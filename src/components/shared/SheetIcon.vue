<template>
  <span class="sheet-icon" :style="{ width: size + 'px', height: size + 'px' }">
    <img :src="base + (tile?.[0] ?? file)" :alt="alt ?? ''" :style="offset" draggable="false" :fetchpriority="lazy ? 'auto' : 'high'" :loading="lazy ? 'lazy' : 'eager'" @error="failed = true">
  </span>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

import icons from 'virtual:icon-sheets';

const props = defineProps<{ file: string, size: number, alt?: string, lazy?: boolean }>();
const base = import.meta.env.BASE_URL;
const failed = ref(false);
const tile = computed(() => failed.value ? undefined : icons[props.file]);
const offset = computed(() => {
  if (tile.value === null || tile.value === undefined)
    return;

  const index = tile.value[1];

  return { width: '800%', height: '800%', left: -100 * (index % 8) + '%', top: -100 * Math.floor(index / 8) + '%' };
});
</script>

<style scoped>
.sheet-icon { display: inline-block; position: relative; overflow: hidden; flex: none; vertical-align: middle; }
.sheet-icon img { position: absolute; inset: 0 auto auto 0; width: 100%; height: 100%; max-width: none; max-height: none; object-fit: contain; pointer-events: none; }
</style>
