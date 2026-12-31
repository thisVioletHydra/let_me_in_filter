<template>
  <section class="editor workspace-pane tier-gallery" tabindex="0" :aria-label="title">
    <header class="gallery-head">
      <div><p class="gallery-step">{{ english ? '2. Preview' : '2. Предпросмотр' }}</p><h1>{{ title }}</h1><p class="gallery-help">{{ english ? 'Choose an item to see its drop.' : 'Выбери предмет, чтобы увидеть дроп.' }}</p></div>
      <span>{{ tiles.length }} предметов · дороже сверху</span>
    </header>
    <div class="gallery-grid">
      <button
        v-for="tile in tiles"
        :key="tile.key"
        type="button"
        class="gallery-tile"
        :style="{ '--edge': tile.edge }"
        :data-peek="tile.item.name"
        @click="emit('choose', tile.item)"
      >
        <img draggable="false" v-if="spriteFor(tile.item.name)" :src="spriteFor(tile.item.name)" alt="" loading="lazy" decoding="async" width="44" height="44">
        <span class="tile-name">{{ tile.item.name }}</span>
        <span class="tile-price">
          <template v-if="tile.price">
            {{ tile.price.whole }}<small>{{ tile.price.fraction }}</small>
            <img draggable="false" :src="moneyIcons[unit]" alt="" width="13" height="13">
          </template>
          <template v-else>Нет котировки</template>
        </span>
        <small class="tile-mechanic">{{ tile.mechanic }}</small>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot.ts';
import type { TierItem } from '#market/price-tiers.ts';

import { computed } from 'vue';
import { english } from '#i18n/locale.ts';
import { command, rulePool } from '#filter/core/studio.ts';
import { findItemQuote } from '#market/economy.ts';
import { poolLabels } from '#market/tiers.ts';
import { paint, rgb } from '#shared/studio/studio-look.ts';
import { moneyIcons, priceParts } from '#shared/studio/use-studio-prices.ts';

const props = defineProps<{
  items: TierItem[],
  title: string,
  market: Market | undefined,
  unit: keyof typeof moneyIcons,
  convertPrice: (divines: number | undefined) => number | undefined,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ choose: [item: TierItem] }>();

function quoteFor({ rule, name }: TierItem): number | undefined {
  if (props.market === undefined)
    return undefined;

  const level = /^==\s+(\d+)$/u.exec(command(rule, 'GemLevel'))?.[1];

  return findItemQuote({ quotes: props.market.quotes, name, gemLevel: level === undefined ? undefined : Number(level) })?.divines;
}

const tiles = computed(() => props.items
  .map((item) => {
    const divines = quoteFor(item);
    const pool = rulePool(item.rule);

    return {
      item,
      key: `${item.rule.id}:${item.name}`,
      divines: divines ?? -1,
      price: divines === undefined ? undefined : priceParts(props.convertPrice(divines)),
      mechanic: pool ? poolLabels[pool] ?? pool : '',
      edge: paint(rgb(item.rule, 'SetBorderColor')),
    };
  })
  .sort((first, second) => second.divines - first.divines));
</script>

<style scoped>
.tier-gallery { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 12px; padding-block: 16px; }
.gallery-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.gallery-head h1 { margin: 0; font-size: clamp(19px, 1.5vw, 24px); }
.gallery-step, .gallery-help { margin: 0; font-size: 12px; color: var(--muted); }
.gallery-step { color: var(--accent); font-weight: 700; margin-bottom: 4px; }
.gallery-head span { color: var(--muted); font-size: 13px; }
.gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; align-content: start; overflow-y: auto; padding: 2px; }
.gallery-tile { aspect-ratio: 1; display: grid; grid-template-rows: 1fr auto auto auto; justify-items: center; gap: 3px; padding: 10px 6px 8px; border: 1px solid color-mix(in srgb, var(--edge) 45%, transparent); border-radius: 12px; background: color-mix(in srgb, var(--edge) 8%, var(--panel)); color: var(--text); cursor: pointer; min-inline-size: 0; }
.gallery-tile:hover { border-color: var(--edge); background: color-mix(in srgb, var(--edge) 16%, var(--panel)); }
.gallery-tile:focus-visible { outline: 2px solid var(--edge); outline-offset: -2px; }
.gallery-tile > img { align-self: center; object-fit: contain; }
.tile-name { max-inline-size: 100%; font-size: 12px; font-weight: 600; line-height: 1.2; text-align: center; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.tile-price { display: inline-flex; align-items: center; gap: 3px; font-size: 13px; font-weight: 700; }
.tile-price small { font-size: .72em; font-weight: 600; color: var(--muted); }
.tile-mechanic { max-inline-size: 100%; font-size: 10px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
