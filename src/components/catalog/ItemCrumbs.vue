<template>
  <small class="crumbs">
    <a :href="viewHref(viewPath(group))" @click="follow($event, '')">{{ group }}</a>
    <template v-if="group !== label"> / <a :href="viewHref(viewPath(group, label))" @click="follow($event, label)">{{ label }}</a></template>
  </small>
</template>

<script setup lang="ts">
import { viewHref, viewPath } from '../../studio/catalog/catalog-route.ts';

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
