<template>
  <p v-if="stats?.kind === 'weapon'" class="stats">
    <span v-for="entry in stats.damage" :key="entry.type" :class="entry.type.toLowerCase()"><ModTerm :en="`${entry.type} Damage`" :ru="names[entry.type]" /> <b>{{ entry.min }}–{{ entry.max }}</b></span>
    <span><ModTerm en="Attacks per Second" ru="Атак в секунду" /> <b>{{ stats.aps.toFixed(2) }}</b></span>
    <span><ModTerm en="Critical Hit Chance" ru="Шанс крита" /> <b>{{ stats.crit.toFixed(stats.crit % 1 ? 2 : 0) }}%</b></span>
    <span class="dps">DPS <b>{{ Math.round(stats.dps) }}</b><template v-if="stats.dps - stats.physical > .5"> (физический {{ Math.round(stats.physical) }})</template></span>
  </p>
  <p v-else-if="stats && (stats.armour || stats.evasion || stats.shield)" class="stats">
    <span v-if="stats.armour"><ModTerm en="Armour" ru="Броня" /> <b>{{ stats.armour }}</b></span>
    <span v-if="stats.evasion"><ModTerm en="Evasion Rating" ru="Уклонение" /> <b>{{ stats.evasion }}</b></span>
    <span v-if="stats.shield"><ModTerm en="Energy Shield" ru="Энергетический щит" /> <b>{{ stats.shield }}</b></span>
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { CraftData } from '../../studio/crafting-sim/data.ts';
import type { Item } from '../../studio/crafting-sim/item.ts';
import { itemStats } from '../../studio/crafting-sim/stats.ts';
import ModTerm from '../shared/ModTerm.vue';

const props = defineProps<{ data: CraftData, item: Item }>();
const stats = computed(() => itemStats(props.data, props.item));
const names = { Physical: 'Физический урон', Fire: 'Урон от огня', Cold: 'Урон от холода', Lightning: 'Урон от молнии', Chaos: 'Урон хаосом' };
</script>

<style scoped>
.stats { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 8px; margin: 2px 0; color: var(--muted); font-size: 11.5px; line-height: 1.35; }
b { color: #fff; }
.fire b { color: #ff7a5c; }
.cold b { color: #6fb8ff; }
.lightning b { color: #ffe36e; }
.chaos b { color: #d38cff; }
.dps b { color: var(--gold); }
</style>
