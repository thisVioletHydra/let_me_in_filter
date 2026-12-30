<template>
  <section v-if="runs.length" class="runs">
    <h2>Замеры авторов</h2>
    <div>
      <article v-for="run in runs" :key="run.video">
        <b>{{ run.income }}</b>
        <small>{{ run.sample }}</small>
        <span><ItemText :text="run.how" /></span>
        <a :href="'https://www.youtube.com/watch?v=' + run.video" target="_blank" rel="noopener">{{ run.author }}, {{ run.date }} ↗</a>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import data from './data/farm-runs.json';
import ItemText from '../../shared/components/ItemText.vue';

// One author per card, taken from auto-captions of the video; not measured by us.
const props = defineProps<{ mechanic: string }>();
const all: Record<string, { income: string, sample: string, how: string, video: string, author: string, date: string }[]> = data;
const runs = computed(() => all[props.mechanic] ?? []);
</script>

<style scoped>
h2 { margin: 12px 0; }
.runs > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
article { display: grid; grid-template-rows: auto auto 1fr auto; gap: 6px; padding: 14px; border-radius: 12px; background: var(--panel); font-size: 13px; }
b { font-size: 18px; color: #ffd190; }
small { color: var(--muted); }
</style>
