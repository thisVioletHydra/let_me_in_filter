<template>
  <div class="quick-actions" role="toolbar" aria-label="Быстрые действия">
    <button
      v-if="hasEconomy"
      type="button"
      class="quick-unit"
      :title="`Цены в ${unit}. Нажми, чтобы показывать в ${nextUnit}`"
      :aria-label="`Валюта цен: ${unit}. Переключить на ${nextUnit}`"
      @click="unit = nextUnit"
    >
      <img draggable="false" :src="moneyIcons[unit]" alt="" width="20" height="20"><span>{{ unit }}</span>
    </button>
    <button v-if="hasEconomy" type="button" title="Цены тиров и формула порогов" aria-label="Цены тиров" @click="emit('prices')">
      <ChartColumn :size="17" aria-hidden="true" /><span>Цены</span>
    </button>
    <button v-if="divine" type="button" title="Divine Orb — опора тира S (1 div)" aria-label="Открыть правило Divine Orb" @click="emit('divine')">
      <img draggable="false" :src="moneyIcons.Divine" alt="" width="18" height="18">
      <span>Divine</span><b>S</b>
    </button>
    <button type="button" :title="`Скрытые правила: ${hiddenCount}`" :aria-label="`Скрытые правила: ${hiddenCount}`" @click="emit('hidden')">
      <EyeOff :size="17" aria-hidden="true" /><span>Скрытые</span>
      <b>{{ hiddenCount }}</b>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Unit } from '#market/economy.ts';

import { ChartColumn, EyeOff } from 'lucide-vue-next';
import { computed } from 'vue';
import { units } from '#market/economy.ts';
import { moneyIcons } from '#shared/studio/use-studio-prices.ts';

defineProps<{ hasEconomy: boolean, hiddenCount: number, divine: boolean }>();
const emit = defineEmits<{ prices: [], hidden: [], divine: [] }>();
const unit = defineModel<Unit>('unit', { required: true });
const nextUnit = computed(() => units[(units.indexOf(unit.value) + 1) % units.length]);
</script>

<style scoped>
.quick-actions { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); align-items: stretch; gap: 6px; }
.quick-actions button { min-inline-size: 0; min-height: 44px; padding: 6px; display: flex; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-raised); color: var(--text); font-size: 11px; cursor: pointer; overflow-wrap: anywhere; }
.quick-actions button:hover, .quick-actions button:focus-visible { border-color: var(--accent); color: var(--accent); }
.quick-actions button:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.quick-actions button :is(img,svg) { flex: none; }
.quick-actions b { font-weight: 700; color: var(--text); }
.quick-unit { border-color: color-mix(in srgb, #e8c37a 50%, var(--line)); }
</style>
