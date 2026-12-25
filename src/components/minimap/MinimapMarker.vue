<template>
  <svg class="minimap-marker" viewBox="0 0 24 24" :style="{ color }" :width="size" :height="size" aria-hidden="true">
    <path :d="marker(shape)" fill="currentColor" stroke="#11151b" stroke-width="3" stroke-linejoin="round" paint-order="stroke" />
    <path :d="marker(shape)" fill="none" stroke="#fff" stroke-width="1.5" opacity=".65" stroke-linejoin="round" />
    <path :d="marker(shape)" fill="#19232d" opacity=".34" transform="translate(4.2 4.2) scale(.65)" />
  </svg>
</template>

<script setup lang="ts">
import { marker } from '../../studio/preview/studio-look.ts';

defineProps<{ shape: string, color: string, size: number }>();
</script>
