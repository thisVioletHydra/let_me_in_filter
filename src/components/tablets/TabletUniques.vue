<template>
  <div class="uniques-grid">
    <article v-for="card in cards" :key="card.name + card.base">
      <header>
        <img :src="card.sources[0]" :data-peek="card.name" data-peek-unique alt="" draggable="false" referrerpolicy="no-referrer" @error="nextIcon($event, card.sources)">
        <div>
          <h3 :data-peek="card.name" data-peek-unique><ModTerm :en="card.name" :ru="card.ru ?? card.name" /></h3>
          <small>{{ card.base.replace(' Tablet', '') }}<span v-if="card.uses" class="uses" title="Осталось зарядов"><Zap :size="12" aria-hidden="true" />{{ card.uses }}</span></small>
        </div>
        <CatalogPrice class="price" :divines="card.divines" :rates="rates" />
      </header>
      <ul v-if="card.mods.length">
        <li v-for="line in card.mods" :key="line.en">
          <component :is="statIcon(line.en)" :size="16" aria-hidden="true" />
          <ModTerm :en="line.en" :ru="line.ru" />
        </li>
      </ul>
      <div v-for="group in card.groups" :key="group.title" class="group">
        <component :is="group.icon" :size="16" :aria-label="group.title" :title="group.title" />
        <span v-for="chip in group.chips" :key="chip.en" class="chip"><ModTerm :en="chip.en" :ru="chip.ru" /></span>
      </div>
      <a :href="trade(card.name, card.base)" target="_blank" rel="noopener">Трейд<TradeMark /></a>
    </article>
  </div>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { Mountain, Skull, Zap } from 'lucide-vue-next';
import { league, items } from '../../data/uniques.json';
import { iconSources, nextIcon } from '../../studio/catalog/unique-art.ts';
import CatalogPrice from '../catalog/CatalogPrice.vue';
import ModTerm from '../shared/ModTerm.vue';
import TradeMark from '../shared/TradeMark.vue';
import { uniquePeek } from '../shared/unique-peek.ts';
import { statIcon } from './stat-icon.ts';

defineProps<{ rates: ExchangeRates | undefined }>();

// Long families of near-identical lines become one row of chips.
const families = [
  { title: 'Боссы на карте', icon: Skull, pattern: /^Map contains (.+?) and many packs/u },
  { title: 'Считается ещё и картой этих биомов', icon: Mountain, pattern: /^Map also counts as a (\w+) Map$/u },
];

const cards = items
  .filter(item => item.base.endsWith(' Tablet'))
  .sort((a, b) => b.price - a.price)
  .map(item => {
    const peek = uniquePeek(item.name)!;
    const lines = peek.lines.map(line => ({ en: line.en, ru: (line.ru ?? line.en).replaceAll('\n', ' · ') }));
    const uses = lines.map(line => /\n(\S+) uses? remaining/u.exec(line.en)?.[1]).find(Boolean)?.replaceAll(/[()]/gu, '');
    const groups = families.map(family => ({
      title: family.title,
      icon: family.icon,
      chips: lines.flatMap(line => {
        const name = family.pattern.exec(line.en)?.[1];

        return name ? [{ en: name, ru: line.ru }] : [];
      }),
    })).filter(group => group.chips.length);
    // «Adds … to a Map» only repeats the base and the uses, both already in the header.
    const mods = lines
      .filter(line => !/uses? remaining/u.test(line.en) && !families.some(family => family.pattern.test(line.en)))
      .map(line => ({ ru: line.ru, en: line.en.replaceAll('\n', ' · ') }));

    return { name: item.name, base: item.base, ru: peek.ru, divines: peek.divines, sources: iconSources(item.icon), uses, groups, mods };
  });

function trade(name: string, type: string) {
  const query = { name, type, status: { option: 'securable' } };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
</script>

<style scoped>
.uniques-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(360px, 100%), 1fr)); gap: 20px; }
article { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 20px; border-radius: 26px; background: var(--card); }
header { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; }
/* The art is 108px at most, so 54px stays sharp on a retina screen. */
img { width: 54px; height: 54px; object-fit: contain; }
h3 { margin: 0; font-size: 15px; line-height: 1.3; color: #ffc792; }
small { display: flex; align-items: center; gap: 10px; color: var(--muted); }
.uses { display: inline-flex; align-items: center; gap: 3px; }
.price { font-size: 20px; font-weight: 700; color: #ffd18b; }
ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; font-size: 13px; line-height: 1.4; }
li, .group { display: flex; gap: 10px; }
li svg, .group svg { flex: none; margin-top: 2px; color: var(--accent); }
.group { flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; }
.chip { padding: 3px 10px; border-radius: 99px; background: #ffffff0f; }
.chip :deep(.mod-term) { text-decoration: none; }
a { display: flex; align-items: center; align-self: flex-end; margin-top: auto; color: var(--text); font-weight: 600; text-decoration: none; }
a:hover { text-decoration: underline; }
</style>
