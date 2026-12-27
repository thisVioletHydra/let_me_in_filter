<template>
  <div v-if="query" class="copy" :class="{ row: type === 'unique' }">
    <RegexField :value="query.EN" tag="Скопировать ENG" />
    <RegexField :value="query.RU" tag="Скопировать RU" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from '../../data/tablet-mods.json';
import { universalTabletQuery } from '../../studio/guides/tablet-offers.ts';
import { uniqueTabletQuery } from '../../studio/guides/tablet-uniques.ts';
import RegexField from '../shared/RegexField.vue';

// The stash search for what is on screen. An empty type means all tablets, «unique» the dear uniques.
const { type } = defineProps<{ type: string }>();
const query = computed(() => {
  if (type === 'unique') return { RU: uniqueTabletQuery('RU'), EN: uniqueTabletQuery('EN') };

  if (type === '') return { RU: universalTabletQuery('RU'), EN: universalTabletQuery('EN') };

  return data.guide.ranks.find(entry => entry.type === type)?.regex;
});
</script>

<style scoped>
.copy { display: grid; gap: 8px; }
.row { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 24px; }
</style>
