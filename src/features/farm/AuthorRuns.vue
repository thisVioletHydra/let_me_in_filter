<template>
  <section v-if="runs.length" class="runs">
    <h2>Отчёты игроков</h2>
    <p>Наблюдения авторов: добыча и оценка лута не равны чистой прибыли.</p>
    <div>
      <article v-for="run in runs" :key="run.url ?? run.video">
        <b>{{ run.income }}</b>
        <small>{{ run.sample }}</small>
        <span><ItemText :text="run.how" /></span>
        <a :href="run.url ?? ('https://www.youtube.com/watch?v=' + run.video)" target="_blank" rel="noopener noreferrer">{{ run.author }}, {{ run.date }} ↗</a>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import data from './data/farm-runs.json';
import ItemText from '#shared/components/ItemText.vue';

type Run = { income: string, sample: string, how: string, video?: string, url?: string, author: string, date: string };
const props = defineProps<{ mechanic: string }>();
const all = data as Record<string, Run[]>;
const runs = computed(() => all[props.mechanic] ?? []);
</script>

<style scoped>
h2 { margin:12px 0; }
.runs p { color:var(--muted); font-size:13px; margin:0 0 12px; }
.runs > div { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr)); gap:12px; }
article { display:grid; grid-template-rows:auto auto 1fr auto; gap:8px; padding:16px; border-radius:12px; background:var(--panel); font-size:13px; overflow-wrap:anywhere; }
b { font-size:18px; color:#ffd190; }
small { color:var(--muted); }
</style>
