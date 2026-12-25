<template>
  <div class="uniques-grid">
    <article v-for="card in cards" :key="card.name + card.base">
      <header>
        <img :src="card.art" :data-peek="card.name" data-peek-unique alt="" draggable="false" @error="fallback($event, card.icon)">
        <CatalogPrice class="price" :divines="card.divines" :rates="rates" />
      </header>
      <h3 :data-peek="card.name" data-peek-unique><ModTerm :en="card.name" :ru="card.ru ?? card.name" /></h3>
      <small>{{ card.base }}</small>
      <ul>
        <li v-for="line in card.lines" :key="line.en"><ModTerm :en="line.en.replaceAll('\n', ' · ')" :ru="(line.ru ?? line.en).replaceAll('\n', ' · ')" /></li>
      </ul>
      <a :href="trade(card.name, card.base)" target="_blank" rel="noopener">Трейд<TradeMark /></a>
    </article>
  </div>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { league, items } from '../../data/uniques.json';
import { iconPayload, localArt } from '../../studio/catalog/unique-art.ts';
import CatalogPrice from '../catalog/CatalogPrice.vue';
import ModTerm from '../shared/ModTerm.vue';
import TradeMark from '../shared/TradeMark.vue';
import { uniquePeek } from '../shared/unique-peek.ts';

defineProps<{ rates: ExchangeRates | undefined }>();

const cards = items
  .filter(item => item.base.endsWith(' Tablet'))
  .sort((a, b) => b.price - a.price)
  .map(item => {
    const peek = uniquePeek(item.name)!;
    const art = iconPayload(item.icon).f;

    return { ...peek, name: item.name, base: item.base, art: art ? localArt(art) : item.icon };
  });

function fallback(event: Event, icon: string) {
  const image = event.target as HTMLImageElement;
  if (image.src !== icon) image.src = icon;
}

function trade(name: string, type: string) {
  const query = { name, type, status: { option: 'securable' } };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
</script>

<style scoped>
.uniques-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 20px; }
article { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 22px; border-radius: 26px; background: var(--card); }
header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
img { width: 72px; height: 72px; object-fit: contain; }
.price { font-size: 22px; font-weight: 700; color: #ffd18b; }
h3 { margin: 0; font-size: 16px; color: #ffc792; }
small { margin-top: -6px; color: var(--muted); }
ul { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 12.5px; color: var(--muted); }
a { display: flex; align-items: center; align-self: flex-end; margin-top: auto; color: var(--text); font-weight: 600; text-decoration: none; }
a:hover { text-decoration: underline; }
</style>
