<template>
  <span class="thumbnail">
    <img :src="baseUrl + 'base-art/' + file" :style="styles[file]" alt="" loading="lazy" draggable="false">
  </span>
</template>

<script setup lang="ts">
import styles from 'virtual:base-thumbnails';

defineProps<{ file: string }>();
const baseUrl = import.meta.env.BASE_URL;
</script>

<style scoped>
.thumbnail { position: relative; display: block; flex: none; width: 96px; aspect-ratio: 1; overflow: hidden; }
img { position: absolute; width: 100%; max-width: none; height: auto; transform-origin: top left; }
</style>
