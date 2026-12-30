<template>
  <div class="callout" :class="variant"><strong>{{ title }}</strong><p><ItemText :text="text" /></p></div>
</template>

<script setup lang="ts">
import ItemText from '../../shared/components/ItemText.vue';

defineProps<{ title: string, text: string, variant: 'warn' | 'info' }>();
</script>

<style scoped>
.callout { margin-top: 2px; padding: 16px 18px; font-size: 15px; line-height: 1.6; border-radius: 12px; border-left: 4px solid #f08a8a; background: #302532; }
.callout.info { border-left-color: #8ab4f8; background: var(--card); }
.callout strong { color: #ffb4b4; }
.callout.info strong { color: #b9d4ff; }
.callout p { margin: 6px 0 0; }
</style>
