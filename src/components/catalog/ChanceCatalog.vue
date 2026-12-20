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
      <p>Для обычных белых баз. Сфера может уничтожить предмет. Автовыбор учитывает только совпадения двух гайдов и Scout.</p>
      <label><Search :size="17" /><input ref="search" v-model="query" @input="selected = ''" type="search" placeholder="База или уникальный предмет · Heavy Belt, Headhunter…" aria-label="Поиск базы или уникального предмета" @keydown.esc="query = ''"><kbd>/</kbd></label>
      <div class="preset">
        <strong>В фильтре · {{ bases.length }} из {{ catalog.length }}</strong>
        <button @click="bases = catalog.filter(row => row.listedPrice >= 1).map(row => row.base)">От 1 DIV</button>
        <button @click="bases = catalog.map(row => row.base)">Все</button>
        <button @click="bases = []">Снять все</button>
        <button class="save" @click="save">Сохранить пресет</button>
      </div>
      <p role="status">{{ message || '«От 1 DIV» учитывает только эти четыре цели. Остальные можно включить вручную.' }}</p>
      <div class="head"><span>Белая база · {{ rows.length }}</span><span>Уникальные предметы на этой базе</span></div>
      <div class="rows">
        <div v-for="row in rows" :key="row.base" class="row" :class="{ active: row === current }">
          <div class="pick">
            <input v-model="bases" type="checkbox" :value="row.base" :aria-label="'Показывать ' + row.base">
            <button class="base" @click="selected = row.targets[0].name">
              <img v-if="spriteFor(row.base)" :src="spriteFor(row.base)" draggable="false" alt="">
              <span>{{ row.base }}<small>{{ row.ru }}</small></span>
              <ArrowRight v-if="row.listed" :size="16" />
            </button>
          </div>
          <div class="targets">
            <button v-for="target in row.targets" :key="target.name" :aria-pressed="target === chosen" @click="choose(target.name)">
              <img v-if="target.icon" :src="target.icon" alt="" draggable="false" referrerpolicy="no-referrer">
              <span>{{ target.name }}<small v-if="target.status !== 'listed'" :class="{ gold: target.status === 'conflict' }">{{ evidence[target.status][0] }}</small><small v-if="target.price">≈ <CatalogPrice compact :rates="rates" :divines="target.price" /></small><small v-else>Нет цены</small></span>
            </button>
          </div>
        </div>
        <p v-if="!rows.length">Нет совпадений. <button @click="query = ''">Сбросить поиск</button></p>
      </div>
    </div>
    <aside v-if="current && chosen" ref="detail">
      <small>Белая база</small>
      <h2>{{ current.base }}</h2>
      <p>{{ current.ru }} · обычная редкость</p>
      <div v-if="chosen.status === 'listed'" class="recipe">
        <img :src="spriteFor(current.base)" :alt="current.base" draggable="false">
        + <img :src="spriteFor('Orb of Chance')" alt="Сфера удачи" draggable="false">
        <ArrowRight :size="20" />
        <img v-if="chosen.icon" :src="chosen.icon" alt="" draggable="false" referrerpolicy="no-referrer">
      </div>
      <h2 class="gold">{{ chosen.name }}</h2>
      <p>{{ chosen.guide?.title }}</p>
      <p v-if="chosen.price">≈ <CatalogPrice compact :rates="rates" :divines="chosen.price" /></p>
      <p v-for="mod in chosen.mods" :key="mod" class="mod">{{ mod }}</p>
      <ChanceEvidence :status="chosen.status" />
      <p v-if="chosen.report">{{ chosen.report.note }} <a :href="chosen.report.url" target="_blank" rel="noopener">Reddit ↗</a></p>
      <p>Шанс успеха неизвестен. Цена по poe.ninja не отражает вероятность.</p>
      <button v-if="current.rule" class="edit" @click="emit('edit', { name: current.base, rule: current.rule })">Правило базы №{{ current.rule.id }} →</button>
      <a :href="'https://www.poe2wiki.net/wiki/' + encodeURIComponent(chosen.name.replaceAll(' ', '_'))" target="_blank" rel="noopener">Проверить на PoE2 Wiki ↗</a>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { TierItem } from '../../market/price-tiers.ts';
import type { CatalogItem } from '../../studio/catalog.ts';

import { ArrowRight, Search } from 'lucide-vue-next';
import { computed, ref, useTemplateRef, watch } from 'vue';
import { items as prices } from '../../data/uniques.json';
import { chanceStatus, evidence, reportFor } from '../../studio/chance-evidence.ts';
import { recipes, saveBases, selectedBases } from '../../studio/chance-preset.ts';

import guideData from '../../data/unique-guide.json';
import ChanceEvidence from './ChanceEvidence.vue';
import CatalogPrice from './CatalogPrice.vue';

const props = defineProps<{
  items: (CatalogItem & { price?: number })[],
  rates: ExchangeRates | undefined,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ back: [], equipment: [], edit: [item: TierItem] }>();

const guides = new Map(Object.entries(guideData));
const orbPrice = computed(() => props.items.find((item) => item.name === 'Orb of Chance')?.price);
const detail = useTemplateRef<HTMLElement>('detail');

function choose(name: string): void {
  selected.value = name;
  detail.value?.scrollTo(0, 0);
  if (window.matchMedia('(max-width: 1150px)').matches)
    detail.value?.scrollIntoView({ block: 'start' });
}

const bases = ref(selectedBases());
const message = ref('');
watch(bases, () => { message.value = 'Есть изменения. Сохрани пресет перед скачиванием.'; });

function save(): void {
  try {
    saveBases(bases.value);
    message.value = 'Сохранено в этом браузере. Скачай .filter или запиши его в игру.';
  } catch {
    message.value = 'Не удалось сохранить пресет. Проверь доступ к хранилищу браузера.';
  }
}

const query = ref('');
const selected = ref('');
const search = useTemplateRef<HTMLInputElement>('search');
const catalog = recipes.map(({ base, names }) => {
  const targets = names.map((name) => {
    const item = prices.find((entry) => entry.name === name && entry.base === base);
    const guide = guides.get(name + ' ' + base);
    const translations: Record<string, string> = guide?.mods ?? {};
    const mods = item?.mods.map((mod) => translations[mod] || mod) ?? [];

    return { name, report: reportFor(base, name), status: chanceStatus(base, name), guide, mods, price: item?.price, icon: item?.icon };
  });

  const listed = targets.filter((target) => target.status === 'listed');

  return { base, targets, listed: listed.length > 0, listedPrice: topPrice(listed), ru: targets[0].guide?.base };
});
const rows = computed(() => {
  const term = query.value.trim().toLowerCase();

  return catalog.flatMap((row) => {
    const match = row.targets.find((target) =>
      [row.base, row.ru, target.name, target.guide?.title].join(' ').toLowerCase().includes(term));
    const rule = props.items.find((item) => item.name === row.base)?.rules.find((entry) => entry.header.startsWith('Show'));

    return match ? [{ ...row, match, rule }] : [];
  }).sort((a, b) => Number(b.listed) - Number(a.listed) || b.listedPrice - a.listedPrice || topPrice(b.targets) - topPrice(a.targets));
});

function topPrice(targets: { price?: number }[]): number {
  return Math.max(0, ...targets.map((target) => target.price ?? 0));
}

const current = computed(() => rows.value.find((row) => row.targets.some((target) => target.name === selected.value)) ?? rows.value[0]);
const chosen = computed(() => current.value?.targets.find((target) => target.name === selected.value) ?? current.value?.match);

defineExpose({ focus: () => search.value?.select() });
</script>

<style scoped src="../../styles/chance.css"></style>
