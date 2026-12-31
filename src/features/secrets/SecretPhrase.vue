<template>
  <template v-for="(part, index) in annotate(text)" :key="index">
    <button v-if="part.name" type="button" class="mention" aria-haspopup="dialog" @click="emit('explain', part.name)"><img v-if="annotations[part.name]?.art" :src="base + 'unique-icons/' + annotations[part.name]?.art" alt="" loading="lazy">{{ part.text }}</button><template v-else>{{ part.text }}</template>
  </template>
</template>

<script setup lang="ts">
import { annotate, annotations } from './annotations.ts';

defineProps<{ text: string }>();
const emit = defineEmits<{ explain: [name: string] }>();
const base = import.meta.env.BASE_URL;
</script>

<style scoped>
.mention { display: inline; font: inherit; font-weight: 600; color: var(--gold); border: none; padding: 0; background: none; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; overflow-wrap: anywhere; }
.mention img { width: 1.35em; height: 1.35em; object-fit: contain; vertical-align: -.32em; margin-right: .16em; }
.mention:hover { text-decoration-style: solid; }
.mention:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
