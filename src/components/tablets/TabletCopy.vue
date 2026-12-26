<template>
  <div v-if="query" class="copy">
    <RegexField :value="query.EN" tag="Скопировать регексп для английского клиента" />
    <RegexField :value="query.RU" tag="Скопировать регексп для русского клиента" />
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
</style>
