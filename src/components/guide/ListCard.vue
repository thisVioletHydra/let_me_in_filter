<template>
  <div class="list-card" :class="variant">
    <strong>{{ title }}</strong>
    <ul>
      <li v-for="line in items" :key="line"><ItemText :text="line" :known="known" :sprite-for="spriteFor" @open="(name) => emit('open', name)" /></li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import ItemText from '../shared/ItemText.vue';

// One titled list: pros, cons, fitting builds, builds to avoid, cost lines.
defineProps<{ title: string, items: string[], variant: 'good' | 'bad' | 'neutral', known: Set<string>, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ open: [name: string] }>();
</script>

<style scoped>
.list-card { padding: 12px 14px; border-radius: 12px; background: #1d1a2e; border: 1px solid #ffffff10; }
.list-card strong { color: #ffd27a; }
.list-card.good strong { color: #8fd18a; }
.list-card.bad strong { color: #f08a8a; }
.list-card ul { margin: 6px 0 0; padding-left: 18px; line-height: 1.5; }
</style>
