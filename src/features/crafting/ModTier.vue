<template>
  <span class="mark">
    <HoverCard v-if="!mod.unique">
      <small :class="[mod.affix, { top: found?.tier === 1, weak: found && found.tier > 3 }]">
        <b v-if="mod.blood" class="blood" title="Кровавая метка: занимает место суффикса"><Droplet :size="12" />S</b>
        <b v-else>{{ mod.affix === 'p' ? 'P' : 'S' }}{{ found?.tier }}</b>
        <span class="ranges"><span v-for="(entry, index) in ranges" :key="index">[{{ entry }}]</span></span>
      </small>
      <template #card>
        <p class="side">{{ mod.affix === 'p' ? 'Префикс' : 'Суффикс' }}</p>
        <table v-if="found">
          <tr v-for="(row, index) in found.ladder" :key="index" :class="{ now: index + 1 === found.tier, locked: row.level > item.level }">
            <th>T{{ index + 1 }}</th><td>{{ row.ranges.join(' · ') }}</td><td>Item Level {{ row.level }}</td>
          </tr>
        </table>
        <p v-if="found" class="side">{{ tierHint(found, item.level) }}</p>
        <p v-if="mod.markRevealEstimate" class="side">Приблизительное раскрытие Mark of the Abyssal Lord: точный порог тира и шансы неизвестны.</p>
        <p v-if="found?.grown" class="side">Свойство Древа Генезиса: игра пишет «Tier 1» на любой ступени.</p>
      </template>
    </HoverCard>
    <small v-else class="unique"><span class="ranges"><span v-for="(entry, index) in ranges" :key="index">[{{ entry }}]</span></span></small>
    <!-- The place of the pictures is kept on every line, so nothing jumps when one appears. -->
    <span v-if="spriteFor" class="from"><ModOrigin v-if="originsOf(mod).length" :mod="mod" :sprite-for="spriteFor" /></span>
  </span>
</template>

<script setup lang="ts">
// The mark of the trade site: P red or S blue with the tier, and the values that tier rolls.
import type { CraftData, Item, Mod } from './sim/index.ts';

import { Droplet } from 'lucide-vue-next';
import { computed } from 'vue';
import { originsOf, range, tierHint, tierOf } from './sim/index.ts';

import HoverCard from './HoverCard.vue';
import ModOrigin from './ModOrigin.vue';

const props = defineProps<{ data: CraftData, item: Item, mod: Mod, spriteFor?: (name: string) => string | undefined }>();
const found = computed(() => tierOf(props.data, props.item, props.mod));
// A line without a tier (essence, desecrated) still shows what it rolls.
const ranges = computed(() => found.value?.ranges ?? [...props.mod.text.matchAll(range)].map(([, low, high]) => `${low}—${high}`));
</script>

<style scoped>
/* Three columns of fixed width on every line: the mark, the ranges, the pictures. */
.mark { display: inline-grid; grid-template-columns: 124px 36px; align-items: center; column-gap: 4px; }
.mark > :first-child { grid-column: 1; }
.from { grid-column: 2; }
.side { margin: 0 0 4px; color: var(--muted); font-size: 12px; }
table { border-collapse: collapse; font-variant-numeric: tabular-nums; white-space: nowrap; }
th, td { padding: 1px 8px; text-align: left; font-weight: 400; }
th { color: var(--quiet); }
td:last-child { color: var(--muted); text-align: right; }
tr.now { background: var(--accent-wash); font-weight: 700; }
tr.locked { opacity: .45; }
small { display: grid; grid-template-columns: 34px 86px; align-items: center; column-gap: 4px; font-size: 12.5px; font-variant-numeric: tabular-nums; line-height: 1.15; text-align: left; white-space: nowrap; cursor: help; }
b { justify-self: start; min-width: 24px; font-size: 13.5px; font-weight: 800; }
.p b { color: #ff7a7a; }
.s b { color: #6fb8ff; }
.s b.blood { display: inline-flex; align-items: center; gap: 2px; color: #ff5a6e; }
/* The two ranges of a line with two values stand one under the other, the same size as any. */
.ranges { grid-column: 2; display: flex; flex-direction: column; color: var(--text); }
.weak .ranges { color: var(--muted); }
.weak b { opacity: .7; }
/* The first tier stands out in gold, whichever side it is on. */
.top b { text-align: center; border-radius: 4px; background: #d9a5202e; box-shadow: inset 0 0 0 1px var(--gold); padding: 2px; }
.top .ranges { color: var(--gold); font-weight: 700; }
.unique .ranges { color: var(--muted); }
</style>
