<template>
  <div class="uniques-grid">
    <article v-for="card in cards" :key="card.name + card.base">
      <header>
        <img :src="card.sources[0]" :data-peek="card.name" data-peek-unique alt="" draggable="false" referrerpolicy="no-referrer" @error="nextIcon($event, card.sources)">
        <div>
          <h3 :data-peek="card.name" data-peek-unique><ModTerm :en="card.name" :ru="card.ru ?? card.name" /></h3>
          <small>{{ card.base.replace(' Tablet', '') }}<span v-if="card.uses" class="uses" title="Осталось зарядов"><Zap :size="12" aria-hidden="true" />{{ card.uses }}</span></small>
        </div>
        <div class="side">
          <CatalogPrice class="price" :divines="card.divines" :rates="rates" />
          <a :href="trade(card.name, card.base)" target="_blank" rel="noopener">Трейд<TradeMark /></a>
        </div>
      </header>
      <ul v-if="card.mods.length">
        <li v-for="line in open.has(card.name) ? card.mods : card.mods.slice(0, shown)" :key="line.en">
          <component :is="statIcon(line.en)" :size="16" aria-hidden="true" />
          <ModTerm :en="line.en" :ru="line.ru" />
        </li>
      </ul>
      <template v-if="card.mods.length <= shown || open.has(card.name)">
        <div v-for="group in card.groups" :key="group.title" class="group">
          <component :is="group.icon" :size="16" :aria-label="group.title" />
          <button v-for="chip in group.chips" :key="chip.en" class="chip" type="button" lang="en"
            @pointerenter="translated[card.name] = chip.ru" @focus="translated[card.name] = chip.ru" @click="translated[card.name] = chip.ru">{{ chip.en }}</button>
          <!-- The translation has its own line, so it never covers the neighbouring chips. -->
          <p v-if="translated[card.name]" lang="ru" role="status">{{ translated[card.name] }}</p>
        </div>
      </template>
      <button v-if="card.mods.length > shown" class="more" type="button" :aria-expanded="open.has(card.name)" @click="toggle(card.name)">
        <component :is="open.has(card.name) ? ChevronUp : ChevronDown" :size="16" aria-hidden="true" />
        {{ open.has(card.name) ? 'Свернуть' : 'Ещё ' + hidden(card) }}
      </button>
    </article>
  </div>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { ChevronDown, ChevronUp, Mountain, Skull, Zap } from 'lucide-vue-next';
import { reactive } from 'vue';
import { league, items } from '../../shared/data/uniques.json';
import { iconSources, nextIcon } from '../../shared/catalog/unique-art.ts';
import CatalogPrice from '../../shared/components/CatalogPrice.vue';
import ModTerm from '../../shared/components/ModTerm.vue';
import TradeMark from '../../shared/components/TradeMark.vue';
import { uniquePeek } from '../../shared/peek/unique-peek.ts';
import { statIcon } from './stat-icon.ts';

defineProps<{ rates: ExchangeRates | undefined }>();

// A long card shows its first lines only, the rest opens on a click.
const shown = 3;
const open = reactive(new Set<string>());
const translated = reactive<Record<string, string>>({});

function toggle(name: string) {
  if (open.has(name)) open.delete(name);
  else open.add(name);
}

function hidden(card: typeof cards[number]) {
  return card.mods.length - shown + card.groups.reduce((sum, group) => sum + group.chips.length, 0);
}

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
.uniques-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(360px, 100%), 1fr)); align-items: start; gap: 20px; }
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
.chip { padding: 3px 10px; border: 0; border-radius: 99px; background: #ffffff0f; color: inherit; font: inherit; cursor: help; }
.chip:hover, .chip:focus-visible { background: var(--card-hover); }
.group p { flex-basis: 100%; margin: 4px 0 0; color: var(--muted); }
.side { display: grid; justify-items: end; gap: 2px; }
.more { display: flex; align-items: center; gap: 6px; align-self: flex-start; padding: 5px 12px; border: 0; border-radius: 99px; background: #ffffff0f; color: var(--muted); font: inherit; font-size: 12.5px; cursor: pointer; }
.more:hover { color: var(--text); }
a { display: flex; align-items: center; color: var(--text); font-size: 13px; font-weight: 600; text-decoration: none; }
a:hover { text-decoration: underline; }
</style>
