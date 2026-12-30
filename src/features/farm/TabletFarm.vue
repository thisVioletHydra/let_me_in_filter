<template>
  <section class="tablet-farm">
    <h2>Фарм табличек</h2>
    <div class="farm">
      <ol>
        <li v-for="(step, index) in guide.farm.steps" :key="step">
          <component :is="stepIcons[index] ?? MapIcon" :size="26" aria-hidden="true" />
          <p><ItemText :text="step" /></p>
        </li>
      </ol>
      <MasterCard :setups="[guide.farm.master]" />
    </div>
    <SwitchGrid title="Атлас: что переключить" tree="atlas" :picks="guide.farm.switches" picked-only />
  </section>
</template>

<script setup lang="ts">
import { Layers, Map as MapIcon, Mountain } from 'lucide-vue-next';

import data from '#features/tablets/data/tablet-mods.json';
import ItemText from '#shared/components/ItemText.vue';
import MasterCard from './MasterCard.vue';
import SwitchGrid from './SwitchGrid.vue';

const { guide } = data;
const stepIcons = [Mountain, MapIcon, Layers];
</script>

<style scoped>
h2 { margin: 40px 0 14px; font-size: 17px; }
.farm { display: flex; flex-wrap: wrap; align-items: stretch; gap: 20px; margin-bottom: 20px; }
.farm ol { flex: 1 1 520px; display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; margin: 0; padding: 0; list-style: none; }
.farm li { padding: 22px; border-radius: 26px; background: var(--card); }
.farm li svg { color: var(--accent); }
.farm p { margin: 14px 0 0; font-size: 13px; }
</style>
