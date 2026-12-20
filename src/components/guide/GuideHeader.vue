<template>
  <header class="guide-header" :style="{ '--tone': tone }">
    <div>
      <p class="eyebrow"><slot name="eyebrow">Патч 1.0</slot></p>
      <h1>{{ title }}</h1>
    </div>
    <button class="ghost" @click="emit('back')">{{ backLabel }}</button>
  </header>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string, tone: string, backLabel?: string }>(), { backLabel: '← Назад' });
const emit = defineEmits<{ back: [] }>();
</script>

<style scoped>
.guide-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding: 22px 24px; margin-bottom: 18px; border-radius: 16px; background: linear-gradient(120deg, #3b2a55 0%, #5a3a2a 55%, #6b4a1e 100%); box-shadow: 0 10px 30px #0006; border-bottom: 3px solid var(--tone, #ffb86b); }
.eyebrow { margin: 0 0 4px; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #ffd9a8; opacity: .85; }
h1 { margin: 0; font-size: 26px; color: #fff4e6; }
.ghost { padding: 9px 14px; border-radius: 10px; border: 1px solid #ffffff22; background: #0003; color: #ffe0b9; font: inherit; cursor: pointer; white-space: nowrap; }
.ghost:hover { background: #0006; }
</style>
