<template>
  <li class="step-card">
    <span class="step-no">{{ number }}</span>
    <p><ItemText :text="text" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" /></p>
  </li>
</template>

<script setup lang="ts">
import ItemText from '../shared/ItemText.vue';

defineProps<{ number: number, text: string, known: Set<string>, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ open: [name: string] }>();
</script>

<style scoped>
.step-card { display: grid; grid-template-columns: 36px 1fr; gap: 12px; align-items: start; padding: 14px 16px; border-radius: 12px; list-style: none; background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 14%, #1d1a2e), #1d1a2e 60%); border: 1px solid color-mix(in srgb, var(--tone) 25%, transparent); }
.step-card p { margin: 0; line-height: 1.75; }
.step-no { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, var(--tone), #c44fb0); color: #1a0f14; font-weight: 800; box-shadow: 0 0 14px color-mix(in srgb, var(--tone) 45%, transparent); }
</style>
