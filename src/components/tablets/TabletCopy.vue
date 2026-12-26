<template>
  <div v-if="query" class="copy">
    <RegexField :value="query.RU" tag="Скопировать регексп для русского клиента" />
    <RegexField :value="query.EN" tag="Скопировать регексп для английского клиента" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from '../../data/tablet-mods.json';
import { universalTabletQuery } from '../../studio/guides/tablet-offers.ts';
import RegexField from '../shared/RegexField.vue';

// The stash search for what is on screen. An empty type means all tablets.
const { type } = defineProps<{ type: string }>();
const query = computed(() => {
  if (type === '') return { RU: universalTabletQuery('RU'), EN: universalTabletQuery('EN') };

  return data.guide.ranks.find(entry => entry.type === type)?.regex;
});
</script>

<style scoped>
.copy { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 24px; }
.copy :deep(button) { height: 48px; padding: 0 22px; font-size: 14px; background: var(--accent); color: var(--canvas); }
.copy :deep(.done button) { background: #2f6b4a; color: white; }
</style>
