<template>
  <small v-if="mod.unique" class="unique" :class="{ vaal: mod.vaal }"><span class="ranges"><span v-for="(entry, index) in ranges" :key="index">[{{ entry }}]</span></span></small>
  <small v-else :class="[mod.affix, { top: found?.tier === 1, weak: found && found.tier > 3 }]" :title="found ? tierHint(found, item.level) : undefined">
    <b v-if="mod.blood" class="blood" title="Кровавая метка: занимает место суффикса"><Droplet :size="12" />S</b>
    <b v-else>{{ mod.affix === 'p' ? 'P' : 'S' }}{{ found?.tier }}</b>
    <span class="ranges" :class="{ two: ranges.length > 1 }"><span v-for="(entry, index) in ranges" :key="index">[{{ entry }}]</span></span>
  </small>
</template>

<script setup lang="ts">
// The mark of the trade site: P red or S blue with the tier, and the values that tier rolls.
import { Droplet } from 'lucide-vue-next';
import { computed } from 'vue';

import { range, tierHint, tierOf } from './sim/index.ts';
import type { CraftData, Item, Mod } from './sim/index.ts';

const props = defineProps<{ data: CraftData, item: Item, mod: Mod }>();
const found = computed(() => tierOf(props.data, props.item, props.mod));
// A line without a tier (essence, desecrated) still shows what it rolls.
const ranges = computed(() => found.value?.ranges ?? [...props.mod.text.matchAll(range)].map(([, low, high]) => `${low}—${high}`));
</script>

<style scoped>
small { display: inline-flex; align-items: center; justify-content: flex-start; gap: 5px; font-size: 12.5px; font-variant-numeric: tabular-nums; line-height: 1.15; text-align: left; white-space: nowrap; cursor: help; }
b { min-width: 24px; font-size: 13.5px; font-weight: 800; }
.p b { color: #ff7a7a; }
.s b { color: #6fb8ff; }
.s b.blood { display: inline-flex; align-items: center; gap: 2px; color: #ff5a6e; }
.ranges { display: flex; gap: 3px; color: var(--text); }
/* Both ranges of a line with two values stand side by side. */
.ranges.two { font-size: 11px; }
.weak .ranges { color: var(--muted); }
.weak b { opacity: .7; }
/* The first tier stands out in gold, whichever side it is on. */
.top b { text-align: center; border-radius: 4px; background: #d9a5202e; box-shadow: inset 0 0 0 1px var(--gold); padding: 2px; }
.top .ranges { color: var(--gold); font-weight: 700; }
.unique .ranges { color: var(--muted); }
</style>
