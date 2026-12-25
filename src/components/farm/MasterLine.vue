<template>
  <section class="master">
    <strong>Мастер Атласа<template v-if="name">: <span lang="en">{{ name }}</span></template></strong>
    <span v-for="talent in master.talents" :key="talent" class="talent">
      <img :src="base + talents[talent]?.icon + '.webp'" alt="" draggable="false">
      <ModTerm :en="talent" :ru="talents[talent]?.ru ?? ''" />
    </span>
    <small v-if="master.note || master.source">{{ master.note }} <a v-if="master.source" :href="master.source.url" target="_blank" rel="noopener">{{ master.source.title }}</a></small>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import data from '../../data/atlas-masters.json';

import ModTerm from '../shared/ModTerm.vue';

const props = defineProps<{ master: { talents: string[], note?: string, source?: { title: string, url: string } } }>();
const talents: Record<string, { master: string, icon: string, ru: string }> = data;
const base = import.meta.env.BASE_URL + 'farm-guides/masters/';
const name = computed(() => talents[props.master.talents[0] ?? '']?.master);
</script>

<style scoped>
.master { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; padding: 10px 16px; border-radius: 12px; background: var(--panel); font-size: 13px; }
.talent { display: inline-flex; align-items: center; gap: 6px; }
img { width: 32px; height: 32px; }
small { flex-basis: 100%; color: var(--muted); }
</style>
