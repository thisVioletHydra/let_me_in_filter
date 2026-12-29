<template>
  <small :class="{ top: found?.tier === 1, high: found && found.tier > 1 && found.tier <= 3 }" :title="found ? tierHint(found, item.level) : undefined">{{ affix }}{{ found?.tier }}</small>
</template>

<script setup lang="ts">
// Prefix or suffix with its tier: the first one stands out, weak ones stay dim.
import { computed } from 'vue';

import type { CraftData } from '../../studio/crafting-sim/data.ts';
import type { Item, Mod } from '../../studio/crafting-sim/item.ts';
import { tierHint, tierOf } from '../../studio/crafting-sim/tiers.ts';

const props = defineProps<{ data: CraftData, item: Item, mod: Mod }>();
const affix = computed(() => props.mod.affix === 'p' ? 'P' : 'S');
const found = computed(() => tierOf(props.data, props.item, props.mod));
</script>

<style scoped>
small { min-width: 26px; color: var(--muted); font-variant-numeric: tabular-nums; text-align: left; cursor: help; opacity: .65; }
small.high { color: var(--text); opacity: 1; }
small.top { color: var(--gold); font-weight: 800; opacity: 1; }
</style>
