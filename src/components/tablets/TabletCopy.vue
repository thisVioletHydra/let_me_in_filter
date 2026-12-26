<template>
  <div v-if="groups.length > 0" class="copy">
    <div v-for="group in groups" :key="group.title">
      <b>{{ group.title }}</b>
      <RegexField :value="group.RU" tag="RU" />
      <RegexField :value="group.EN" tag="EN" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from '../../data/tablet-mods.json';
import { randomTabletQuery, universalTabletQuery } from '../../studio/guides/tablet-offers.ts';
import RegexField from '../shared/RegexField.vue';

// Stash search queries as copy buttons. An empty type means all tablets.
const { type } = defineProps<{ type: string }>();
const groups = computed(() => {
  if (type === '') {
    return [
      { title: 'Дорогие в тайнике', RU: universalTabletQuery('RU'), EN: universalTabletQuery('EN') },
      { title: 'Со случайным свойством', ...randomTabletQuery },
    ];
  }

  const regex = data.guide.ranks.find(entry => entry.type === type)?.regex;

  return regex?.RU ? [{ title: 'Дорогие в тайнике', ...regex }] : [];
});
</script>

<style scoped>
.copy { display: flex; flex-wrap: wrap; gap: 10px 32px; margin-bottom: 24px; }
.copy > div { display: flex; align-items: center; gap: 8px; }
b { margin-right: 4px; font-size: 13px; }
</style>
