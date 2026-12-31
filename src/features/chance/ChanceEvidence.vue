<template>
  <div class="evidence" :data-status="status">
    <strong>Сфера удачи · {{ evidence[status][0] }}</strong>
    <p>{{ reference ? (english ? reference.noteEn : reference.note) : evidence[status][1] }}</p>
    <details v-if="reference">
      <summary>{{ english ? 'Sources' : 'Источники' }} · {{ reference.version }} · {{ reference.checked }}</summary>
      <a v-for="link in reference.links" :key="link.url" :href="link.url" target="_blank" rel="noopener">{{ link.label }} ↗</a>
    </details>
    <details v-else-if="status !== 'unknown'">
      <summary>Источники · 1.0.0 · {{ chanceChecked }}</summary>
      <p>POE2TOOLS и Crafting Guide сверены {{ chanceChecked }}, отметки Scout не перепроверялись с 19.12.2026.</p>
      <a href="https://api.poe2scout.com/swagger/index.html" target="_blank" rel="noopener">Scout ↗</a>
      <a v-if="['listed', 'conflict'].includes(status)" href="https://poe2tools.net/en/orb-of-chance/" target="_blank" rel="noopener">POE2TOOLS ↗</a>
      <a v-if="['listed', 'guide', 'blocked'].includes(status)" href="https://brandon-van-zyl.github.io/poe2-crafting-guide/uniques/chancing/" target="_blank" rel="noopener">Crafting Guide ↗</a>
    </details>
  </div>
</template>

<script setup lang="ts">
import type { ChanceReference, ChanceStatus } from './chance-evidence.ts';

import { english } from '#i18n/locale.ts';
import { chanceChecked } from '#shared/data/price-dates.ts';
import { evidence } from './chance-evidence.ts';

defineProps<{ status: ChanceStatus, reference?: ChanceReference }>();
</script>

<style scoped>
.evidence { margin: 12px 0; padding: 10px 12px; background: var(--well); border-radius: 9px; border-left: 3px solid currentColor; color: var(--muted); }
.evidence[data-status=listed] { color: #84e3c1; }
.evidence[data-status=conflict] { color: #ffd18c; }
.evidence[data-status=blocked] { color: #ff9797; }
p { margin: 5px 0; line-height: 1.45; color: var(--text); }
summary, a { cursor: pointer; color: var(--accent); font-size: 12px; }
a { display: inline-block; margin: 6px 10px 0 0; }
</style>
