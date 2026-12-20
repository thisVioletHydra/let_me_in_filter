<template>
  <div class="callout" :class="variant"><strong>{{ title }}</strong><p><ItemText :text="text" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" /></p></div>
</template>

<script setup lang="ts">
import ItemText from '../shared/ItemText.vue';

defineProps<{ title: string, text: string, variant: 'warn' | 'info', known: Set<string>, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ open: [name: string] }>();
</script>

<style scoped>
.callout { margin-top: 16px; padding: 14px 16px; border-radius: 12px; border-left: 4px solid #f08a8a; background: linear-gradient(90deg, #4a1f26, #2a1a22); }
.callout.info { border-left-color: #8ab4f8; background: linear-gradient(90deg, #1f2b4a, #1a2030); }
.callout strong { color: #ffb4b4; }
.callout.info strong { color: #b9d4ff; }
.callout p { margin: 6px 0 0; }
</style>
