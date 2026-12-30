<template>
  <span class="research" :tabindex="details ? 0 : undefined" :title="details ? undefined : 'Качество гайда ' + research.percent + '%. ' + research.missing">
    <span class="ring" role="img" :aria-label="'Качество гайда ' + research.percent + '%'" :style="{ '--done': research.percent + '%' }">{{ research.percent }}%</span>
    <small>Качество гайда</small>
    <span v-if="details" class="tip">
      <b>Качество гайда: {{ research.percent }}%</b>
      <a v-for="source in research.sources" :key="source.url + source.by" :href="source.url" target="_blank" rel="noopener">{{ source.by }}{{ source.kind === 'measure' ? ' · замер' : source.kind === 'general' ? ' · по теме, не про маршрут' : '' }} ↗</a>
      <span>{{ research.missing }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import type { Research } from './research.ts';

defineProps<{ research: Research, details?: boolean }>();
</script>

<style scoped>
.research { position: relative; display: inline-grid; justify-items: center; gap: 3px; flex: none; }
small { font-size: 10px; line-height: 1.1; color: var(--text); white-space: nowrap; }
.ring { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; background: radial-gradient(closest-side, #101a2e 76%, transparent 78%), conic-gradient(#6fdc9a var(--done), #ffffff24 0); font-size: 11px; font-weight: 700; color: #fff; }
.tip { display: none; position: absolute; top: 100%; left: 0; z-index: 4; width: min(260px, 70vw); padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); font-size: 12.5px; text-align: left; box-shadow: 0 10px 28px #0008; }
.research:is(:hover, :focus-within) .tip { display: grid; gap: 6px; }
</style>
