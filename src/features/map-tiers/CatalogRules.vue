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
    </div>
    <div class="stage"><span class="item-label" :style="labelStyle(active)">{{ item.name }}</span></div>
    <button class="button primary" @click="emit('edit', { rule: active, name: item.name })">
      <Pencil :size="15" /> Изменить правило
    </button>
  </section>
  <section v-else class="rule-preview">
    <div class="stage"><span class="item-label plain">{{ item.name }}</span></div>
    <p>Своего правила в фильтре нет, показан обычный вид.</p>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';
import type { useRuleLibrary } from '../../shared/studio/use-rule-library.ts';
import type { TierItem } from '../../market/price-tiers.ts';
import type { CatalogItem } from '../../shared/catalog/catalog.ts';

import { computed } from 'vue';
import { Pencil } from 'lucide-vue-next';
import { labelStyle } from '../../shared/studio/studio-look.ts';

const props = defineProps<{
  item: CatalogItem,
  rules: Rule[],
  library: ReturnType<typeof useRuleLibrary>,
}>();
const emit = defineEmits<{ edit: [item: TierItem] }>();
const labels = { show: 'Показ', hide: 'Скрытие', off: 'Выкл.' };
const index = defineModel<number>('index', { default: 0 });
const active = computed(() => props.item.rules[index.value] ?? props.item.rules[0]);
</script>

<style scoped>
.rule-preview { display: grid; gap: 10px; }
label { display: grid; gap: 6px; min-width: 0; color: var(--muted); }
select { min-width: 0; max-width: 100%; }
.summary { color: var(--muted); }
.stage { display: grid; place-items: center; min-block-size: 108px; border-radius: 12px; padding: 12px; }
.plain { color: rgb(200 200 200); border-color: transparent; background: rgb(0 0 0 / .85); font-size: 19px; }
p { margin: 0; font-size: 12px; color: var(--quiet); }
.button { display: flex; gap: 8px; justify-content: center; align-items: center; }
</style>
