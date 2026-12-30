<template>
  <ItemSidebar :name="{ en: item.name, ru: item.info?.ru }" :facts="itemFacts(item)" :lines="itemLines(item, hit)" :usage="itemUsage(item)" :source="itemSource(item)" :share-url="itemLink(item.name)">
    <template #crumbs><ItemCrumbs :group="item.group" :label="item.label" @open="emit('crumb', $event)" /></template>
    <template #actions>
      <button class="favorite" aria-label="В избранное" :aria-pressed="favorite" @click="emit('favorite')"><Star :size="19" /></button>
    </template>
    <template #icon><img v-if="spriteFor(item.name)" class="portrait" :src="spriteFor(item.name)" alt="" draggable="false"></template>
    <template #price>
      <PriceLine :divines="price" :rates="rates" :fetched-at="market?.fetchedAt" :estimate="item.info?.estimate"
        :note="{ en: item.en?.priceNote, ru: item.info?.priceNote }" :traded="traded" />
    </template>
    <template #useful>
      <CatalogRules v-model:index="ruleIndex" :item="item" :rules="rules" :library="library" @edit="emit('edit', $event)" />
      <template v-if="similar.length">
        <p class="related-title">Похожие предметы · Similar items</p>
        <div>
          <button v-for="other in similar" :key="other.name" :data-peek="other.name" class="related" @click="emit('choose', other)">
            <img v-if="spriteFor(other.name)" :src="spriteFor(other.name)" alt="" draggable="false">{{ other.name }}
          </button>
        </div>
      </template>
    </template>
  </ItemSidebar>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { Rule } from '#filter/core/studio';
import type { Market } from '#market/snapshot';
import type { TierItem } from '../../market/price-tiers.ts';
import type { useRuleLibrary } from '../../shared/studio/use-rule-library.ts';
import type { CatalogItem } from '../../shared/catalog/catalog.ts';

import { Star } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';
import { exchangeKey } from '#market/exchange';
import { useExchange } from '../../shared/studio/use-exchange.ts';
import { itemLink } from '../../shared/catalog/catalog-route.ts';
import { catalogPrice, gemLevel, mechanics, searchTerms } from '../../shared/catalog/catalog.ts';
import { itemFacts, itemLines, itemUsage } from '../../shared/catalog/item-card.ts';
import { itemSource } from '../../shared/item/item-source.ts';

import ItemSidebar from '../../shared/item/ItemSidebar.vue';
import PriceLine from '../../shared/item/PriceLine.vue';
import CatalogRules from '../map-tiers/CatalogRules.vue';
import ItemCrumbs from './ItemCrumbs.vue';

const props = defineProps<{
  item: CatalogItem & { level?: number },
  // The current list, where similar items are picked from.
  siblings: CatalogItem[],
  // The description line that matched the search.
  hit: string,
  favorite: boolean,
  rates: ExchangeRates | undefined,
  market: Market | undefined,
  rules: Rule[],
  library: ReturnType<typeof useRuleLibrary>,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{
  choose: [item: CatalogItem],
  favorite: [],
  crumb: [label: string],
  edit: [item: TierItem],
}>();

const similar = computed(() => {
  const { item } = props;
  const tags = mechanics.filter((tag) => item.text.includes(searchTerms(tag)[0]));

  return props.siblings.filter((other) => other.name !== item.name && other.label === item.label
    && (!tags.length || tags.some((tag) => other.text.includes(searchTerms(tag)[0])))).slice(0, 4);
});

const ruleIndex = ref(0);
watch(() => props.item.name, () => {
  ruleIndex.value = 0;
});
const rule = computed(() => props.item.rules[ruleIndex.value] ?? props.item.rules[0]);
const price = computed(() => catalogPrice(props.item, props.market, rule.value));
const exchange = useExchange();
const traded = computed(() => {
  const data = exchange.value;
  const found = data && data.league === props.market?.league
    ? data.items[exchangeKey(props.item.name, gemLevel(rule.value))]
    : undefined;

  return found && data && { ...found, hours: data.hours };
});
</script>

<style scoped>
button { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border: 0; border-radius: 9px; background: transparent; color: var(--text); text-align: left; cursor: pointer; }
button:hover { background: var(--panel-raised); }
.favorite[aria-pressed=true] { color: #ffd483; }
.favorite[aria-pressed=true] svg { fill: currentColor; }
.portrait { width: 92px; height: 92px; object-fit: contain; filter: drop-shadow(0 7px 10px #0007); }
.related { width: 100%; }
.related img { width: 24px; height: 24px; object-fit: contain; }
.related-title { margin: 0; color: var(--quiet); font-size: 12px; }
</style>
