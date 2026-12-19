<template>
  <section class="chance">
    <div class="board">
      <header>
        <img :src="spriteFor('Orb of Chance')" alt="" draggable="false">
        <h1>Сфера удачи</h1>
        <span v-if="orbPrice">Одна сфера ≈ <CatalogPrice compact :rates="rates" :divines="orbPrice" /></span>
        <button @click="emit('equipment')">Вся экипировка</button>
        <button aria-label="Все предметы" @click="emit('back')">← Все предметы</button>
      </header>
      <p>Подбирай белые базы. Без предзнаменований сфера даст один из уникальных предметов или уничтожит базу.</p>
      <label><Search :size="17" /><input ref="search" v-model="query" @input="selected = ''" type="search" placeholder="База или уникальный предмет · Heavy Belt, Headhunter…" aria-label="Поиск базы или уникального предмета" @keydown.esc="query = ''"><kbd>/</kbd></label>
      <div class="head"><span>Белая база · {{ rows.length }}</span><span>По цене самого дорогого результата ↓</span></div>
      <div class="rows">
        <div v-for="row in rows" :key="row.base" class="row" :class="{ active: row === current }">
          <button class="base" @click="selected = row.targets[0].name">
            <img v-if="spriteFor(row.base)" :src="spriteFor(row.base)" draggable="false" alt="">
            <span>{{ row.base }}<small>{{ row.ru }}</small></span>
            <ArrowRight :size="16" />
          </button>
          <div class="targets">
            <button v-for="target in row.targets" :key="target.name" :aria-pressed="target === chosen" @click="choose(target.name)">
              <img v-if="target.icon" :src="target.icon" alt="" draggable="false" referrerpolicy="no-referrer">
              <span>{{ target.name }}<small v-if="target.price">≈ <CatalogPrice compact :rates="rates" :divines="target.price" /></small><small v-else>Нет цены</small></span>
            </button>
          </div>
        </div>
        <p v-if="!rows.length">Нет совпадений. <button @click="query = ''">Сбросить поиск</button></p>
      </div>
    </div>
    <aside v-if="current && chosen" ref="detail">
      <small>Что подобрать</small>
      <h2>{{ current.base }}</h2>
      <p>{{ current.ru }} · обычная редкость</p>
      <div class="recipe">
        <img :src="spriteFor(current.base)" :alt="current.base" draggable="false">
        + <img :src="spriteFor('Orb of Chance')" alt="Сфера удачи" draggable="false">
        <ArrowRight :size="20" />
        <img v-if="chosen.icon" :src="chosen.icon" alt="" draggable="false" referrerpolicy="no-referrer">
      </div>
      <h2 class="gold">{{ chosen.name }}</h2>
      <p>{{ chosen.guide?.title }}</p>
      <p v-if="chosen.price">≈ <CatalogPrice compact :rates="rates" :divines="chosen.price" /></p>
      <p v-for="mod in chosen.mods" :key="mod" class="mod">{{ mod }}</p>
      <p v-if="current.excluded">Сферой не получить · {{ current.excluded }}</p>
      <p>Шанс успеха неизвестен. Цена по poe.ninja не отражает вероятность.</p>
      <button v-if="current.rule" class="edit" @click="emit('edit', { name: current.base, rule: current.rule })">Правило базы №{{ current.rule.id }} →</button>
      <a :href="'https://www.poe2wiki.net/wiki/' + encodeURIComponent(chosen.name.replaceAll(' ', '_'))" target="_blank" rel="noopener">Проверить на PoE2 Wiki ↗</a>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { TierItem } from '../market/price-tiers.ts';
import type { CatalogItem } from '../studio/catalog.ts';

import { ArrowRight, Search } from 'lucide-vue-next';
import { computed, ref, useTemplateRef } from 'vue';
import { items as prices } from '../data/uniques.json';

import guideData from '../data/unique-guide.json';
import CatalogPrice from './CatalogPrice.vue';

const props = defineProps<{
  items: (CatalogItem & { price?: number })[],
  rates: ExchangeRates | undefined,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ back: [], equipment: [], edit: [item: TierItem] }>();

// PoE2 Wiki, item acquisition: only include explicitly chanceable uniques.
const recipes = [
  { base: 'Heavy Belt', names: ['Headhunter', 'Waistgate'], excluded: "Zerphi's Genesis" },
  { base: 'Utility Belt', names: ['Mageblood', "Cat O' Nine Tails"], excluded: 'Ingenuity' },
  { base: 'Lamellar Mail', names: ['The Fallen Formation'] },
  { base: 'Silver Charm', names: ['The Fall of the Axe'] },
  { base: 'Tribal Mask', names: ['The Vertex'], excluded: 'Glimpse of Chaos' },
  { base: 'Leather Vest', names: ['The Wanderer', 'Bristleboar'] },
  { base: 'Gargantuan Mana Flask', names: ['Lavianga\'s Spirits'] },
  { base: 'Commander Sword', names: ['Benevolence'] },
  { base: 'Giant Maul', names: ['The Hammer of Faith'] },
  { base: 'Intricate Crest Shield', names: ['Prism Guardian'] },
  { base: 'Primed Quiver', names: ['Cadiro\'s Gambit'] },
  { base: 'Morning Star', names: ['Brutus\' Lead Sprinkler'] },
  { base: 'Bloodstone Amulet', names: ['Yoke of Suffering', 'The Anvil'], excluded: 'Dreadroar' },
  { base: 'Jade Amulet', names: ['Defiance of Destiny', 'Surefooted Sigil'], excluded: 'Choir of the Storm' },
  { base: 'Conqueror Plate', names: ['Kaom\'s Heart'] },
  { base: 'Plumed Cap', names: ['Alpha\'s Howl'] },
  { base: 'Stellar Amulet', names: ['Astramentis', "Hinekora's Will", "Hinekora's Sight", 'Fixation of Yix'], excluded: 'Strugglescream, Fellflight' },
  { base: 'Gold Ring', names: ["Ventor's Gamble", 'Andvarius', 'Perandus Seal'] },
  { base: 'Sapphire Ring', names: ['Dream Fragments', 'Polcirkeln', 'Whisper of the Brotherhood'] },
  { base: 'Attuned Wand', names: ['Lifesprig'] },
  { base: 'Siphoning Wand', names: ["Adonia's Ego"] },
];
const guides = new Map(Object.entries(guideData));
const orbPrice = computed(() => props.items.find((item) => item.name === 'Orb of Chance')?.price);
const detail = useTemplateRef<HTMLElement>('detail');

function choose(name: string): void {
  selected.value = name;
  detail.value?.scrollTo(0, 0);
  if (window.matchMedia('(max-width: 1150px)').matches)
    detail.value?.scrollIntoView({ block: 'start' });
}

const query = ref('');
const selected = ref('');
const search = useTemplateRef<HTMLInputElement>('search');
const catalog = recipes.map(({ base, names, excluded }) => {
  const targets = names.map((name) => {
    const item = prices.find((entry) => entry.name === name && entry.base === base);
    const guide = guides.get(name + ' ' + base);
    const translations: Record<string, string> = guide?.mods ?? {};
    const mods = item?.mods.map((mod) => translations[mod] || mod) ?? Object.values(translations);

    return { name, guide, mods, price: item?.price, icon: item?.icon };
  });

  return { base, excluded, targets, ru: targets[0].guide?.base };
});
const rows = computed(() => {
  const term = query.value.trim().toLowerCase();

  return catalog.flatMap((row) => {
    const match = row.targets.find((target) =>
      [row.base, row.ru, target.name, target.guide?.title].join(' ').toLowerCase().includes(term));
    const rule = props.items.find((item) => item.name === row.base)?.rules[0];

    return match ? [{ ...row, match, rule }] : [];
  }).sort((a, b) => topPrice(b.targets) - topPrice(a.targets));
});

function topPrice(targets: { price?: number }[]): number {
  return Math.max(...targets.map((target) => target.price ?? 0));
}

const current = computed(() => rows.value.find((row) => row.targets.some((target) => target.name === selected.value)) ?? rows.value[0]);
const chosen = computed(() => current.value?.targets.find((target) => target.name === selected.value) ?? current.value?.match);

defineExpose({ focus: () => search.value?.select() });
</script>

<style scoped src="../styles/chance.css"></style>
