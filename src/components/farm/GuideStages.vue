<template>
  <nav aria-label="Этап фарма">
    <button :aria-pressed="!spending" @click="spending = false">
      <img draggable="false" :src="base + 'atlas.webp'" alt="">
      <span><small>01 · {{ startLabel }}</small>{{ start }}</span>
    </button>
    <button :aria-pressed="spending" @click="spending = true">
      <img draggable="false" :src="base + art + '.webp'" alt="">
      <span><small>02 · {{ endLabel }}</small>{{ end }}</span>
    </button>
  </nav>
  <header>
    <h2>{{ title }}</h2>
    <div role="group" aria-label="Язык названий в игре и на торговом сайте">
      Клиент
      <button v-for="lang in languages" :key="lang" :aria-pressed="client === lang" @click="client = lang">{{ lang }}</button>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{ start: string, end: string, title: string, art: string, startLabel: string, endLabel: string }>();
const spending = defineModel<boolean>({ required: true });
const client = defineModel<'EN' | 'RU'>('client', { required: true });
const languages = ['EN', 'RU'] as const;
const base = import.meta.env.BASE_URL + 'farm-guides/';
</script>

<style scoped src="./planner.css"></style>
