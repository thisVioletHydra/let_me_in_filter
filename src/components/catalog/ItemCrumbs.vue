<template>
  <small class="crumbs">
    <a :href="viewHash(group, '')" @click="follow($event, '')">{{ group }}</a>
    <template v-if="group !== label"> / <a :href="viewHash(group, label)" @click="follow($event, label)">{{ label }}</a></template>
  </small>
</template>

<script setup lang="ts">
import { viewHash } from '../../studio/catalog/catalog-hash.ts';

defineProps<{ group: string, label: string }>();
const emit = defineEmits<{ open: [label: string] }>();

// A modified click opens the list in a new tab, as for any link.
function follow(event: MouseEvent, label: string): void {
  if ([event.ctrlKey, event.metaKey, event.shiftKey, event.altKey].some(Boolean))
    return;

  event.preventDefault();
  emit('open', label);
}
</script>

<style scoped>
a { color: inherit; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: color-mix(in srgb, currentColor 55%, transparent); }
a:hover, a:focus-visible { color: var(--accent); text-decoration-color: currentColor; }
</style>
