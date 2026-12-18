<template>
  <section v-if="item.rules.length" class="rule-preview">
    <label v-if="item.rules.length > 1">
      Правило
      <select v-model="index">
        <option v-for="(rule, position) in item.rules" :key="rule.id" :value="position">
          №{{ rules.indexOf(rule) + 1 }} · {{ library.ruleSummary(rule) }}
        </option>
      </select>
    </label>
    <div class="summary">
      <span>{{ labels[library.ruleStatus(active)] }} · №{{ rules.indexOf(active) + 1 }}</span>
      <b v-if="price !== undefined">{{ formatPrice(price) }} Divine</b>
    </div>
    <div class="stage"><span class="item-label" :style="labelStyle(active)">{{ item.name }}</span></div>
    <button class="button primary" @click="emit('edit', { rule: active, name: item.name })">
      <Pencil :size="15" /> Изменить правило
    </button>
  </section>
  <p v-else>В фильтре нет правила с прямым указанием этого предмета.</p>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { Market } from '#market/snapshot';
import type { useRuleLibrary } from '../composables/use-rule-library.ts';
import type { TierItem } from '../market/price-tiers.ts';
import type { CatalogItem } from '../studio/catalog.ts';

import { computed, ref } from 'vue';
import { Pencil } from 'lucide-vue-next';
import { command } from '#filter/core/studio';
import { findItemQuote } from '#market/economy';
import { formatPrice } from '../composables/use-studio-prices.ts';
import { labelStyle } from '../studio/studio-look.ts';

const props = defineProps<{
  item: CatalogItem,
  rules: Rule[],
  library: ReturnType<typeof useRuleLibrary>,
  market: Market | undefined,
}>();
const emit = defineEmits<{ edit: [item: TierItem] }>();
const labels = { show: 'Показ', hide: 'Скрытие', off: 'Выкл.' };
const index = ref(0);
const active = computed(() => props.item.rules[index.value] ?? props.item.rules[0]);
const price = computed(() => {
  if (props.market === undefined || active.value === undefined)
    return undefined;

  const level = /^==\s+(\d+)$/u.exec(command(active.value, 'GemLevel'))?.[1];

  return findItemQuote({
    quotes: props.market.quotes,
    name: props.item.name,
    gemLevel: level === undefined ? undefined : Number(level),
  })?.divines;
});
</script>

<style scoped>
.rule-preview { display: grid; gap: 12px; margin-block: 18px; }
label { display: grid; gap: 6px; min-width: 0; color: var(--muted); }
select { min-width: 0; max-width: 100%; }
.summary { display: flex; justify-content: space-between; }
.stage { display: grid; place-items: center; min-block-size: 108px; border-radius: 12px; padding: 12px; }
.button { display: flex; gap: 8px; justify-content: center; align-items: center; }
</style>
