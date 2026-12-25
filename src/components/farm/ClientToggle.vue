<template>
  <header>
    <h2>{{ title }}</h2>
    <div role="group" aria-label="Язык названий в игре и на торговом сайте">
      Клиент
      <button v-for="lang in languages" :key="lang" :aria-pressed="client === lang" @click="client = lang">{{ lang }}</button>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{ title: string }>();
const client = defineModel<'EN' | 'RU'>('client', { required: true });
const languages = ['EN', 'RU'] as const;
</script>

<style scoped src="./planner.css"></style>
