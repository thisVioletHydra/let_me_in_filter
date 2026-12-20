<template>
  <div class="facts">
    <div v-for="fact in facts" :key="fact.label"><span>{{ fact.label }}</span><ItemText v-if="fact.items" :text="fact.value" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" /><template v-else>{{ fact.value }}</template></div>
    <div class="difficulty"><span>Сложность</span><Meter :effort="effort" /></div>
  </div>
</template>

<script setup lang="ts">
import ItemText from '../shared/ItemText.vue';
import Meter from '../shared/Meter.vue';

export interface Fact { label: string, value: string, items?: boolean }
defineProps<{ facts: Fact[], effort: number, known: Set<string>, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ open: [name: string] }>();
</script>

<style scoped>
.facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-bottom: 12px; }
.facts > div { padding: 12px 14px; border-radius: 12px; background: #1d1a2e; border: 1px solid #ffffff10; line-height: 1.4; }
.facts span { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #a99aa0; margin-bottom: 4px; }
.difficulty .meter { margin-top: 6px; }
</style>
