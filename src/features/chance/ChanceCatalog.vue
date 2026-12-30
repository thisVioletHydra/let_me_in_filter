<template>
  <section class="chance">
    <div class="board page-body">
      <header class="page-head">
        <h1>Сфера удачи</h1>
        <button @click="emit('equipment')">Вся экипировка</button>
        <button aria-label="Все предметы" @click="emit('back')">← Все предметы</button>
      </header>
      <p>Для обычных белых баз. Сфера может уничтожить предмет. По умолчанию отмечены базы с уникальными предметами от 1 DIV, дорогие идут первыми.</p>
      <div class="stats">
        <StatCard title="Дороже всех подтверждённых" hero>
          <CatalogPrice v-if="jackpot?.price" compact :rates="rates" :divines="jackpot.price" />
          <template v-else>—</template>
          <template #hint>{{ jackpot?.name }}</template>
          <template #icon><img v-if="jackpot?.icon" :src="jackpot.icon" alt="" referrerpolicy="no-referrer"></template>
        </StatCard>
        <StatCard v-if="orbPrice" title="Одна сфера" tone="gold">
          <CatalogPrice compact :rates="rates" :divines="orbPrice" />
          <template #hint>Orb of Chance</template>
          <template #icon><img v-if="spriteFor('Orb of Chance')" :src="spriteFor('Orb of Chance')" alt=""></template>
        </StatCard>
        <StatCard title="Баз в фильтре" tone="violet">
          {{ bases.length }}
          <template #hint>из {{ catalog.length }}</template>
          <template #icon><ListChecks :size="22" /></template>
        </StatCard>
      </div>
      <label><Search :size="17" /><input ref="search" v-model="query" @input="selected = ''" type="search" placeholder="База или уникальный предмет · Heavy Belt, Headhunter…" aria-label="Поиск базы или уникального предмета" @keydown.esc="query = ''"><kbd>/</kbd></label>
      <div class="preset">
        <strong>В фильтре · {{ bases.length }} из {{ catalog.length }}</strong>
        <button @click="bases = [...expensiveBases]">От 1 DIV</button>
        <button @click="bases = catalog.map(row => row.base)">Все</button>
        <button @click="bases = []">Снять все</button>
        <button class="save" @click="save">Сохранить пресет</button>
      </div>
      <p role="status">{{ message || '«От 1 DIV» смотрит только на цену. Возможность получить предмет сферой у части баз не подтверждена.' }}</p>
      <div class="head"><span>Белая база · {{ rows.length }}</span><span>Уникальные предметы на этой базе</span></div>
      <div class="rows">
        <div v-for="row in rows" :key="row.base" class="row" :class="{ active: row === current }">
          <div class="pick">
            <input v-model="bases" type="checkbox" :value="row.base" :aria-label="'Показывать ' + row.base">
            <button class="base" :data-peek="row.base" @click="selected = row.targets[0].name">
              <img v-if="spriteFor(row.base)" :src="spriteFor(row.base)" draggable="false" alt="">
              <span>{{ row.base }}<small>{{ row.ru }}</small></span>
              <ArrowRight v-if="row.listed" :size="16" />
            </button>
          </div>
          <div class="targets">
            <button v-for="target in row.targets" :key="target.name" :data-peek="target.name" data-peek-unique :aria-pressed="target === chosen" @click="choose(target.name)">
              <img v-if="target.icon" :src="target.icon" alt="" draggable="false" referrerpolicy="no-referrer">
              <span>{{ target.name }}<small v-if="target.status !== 'listed'" :class="{ gold: target.status === 'conflict' }">{{ evidence[target.status][0] }}</small><small v-if="target.price">≈ <CatalogPrice compact :rates="rates" :divines="target.price" /></small><small v-else>Нет цены</small></span>
            </button>
          </div>
        </div>
        <p v-if="!rows.length">Нет совпадений. <button @click="query = ''">Сбросить поиск</button></p>
      </div>
    </div>
    <aside v-if="current && chosen" ref="detail">
      <ItemSidebar :name="{ en: chosen.name, ru: chosen.guide?.title }" :lines="chosen.lines" :share-url="itemLink(chosen.name, 'Экипировка')" :db-path="chosen.guide?.url" :source="uniqueSource(chosen.guide?.source)"
        :facts="[{ en: 'Unique item', ru: 'Уникальный предмет' }, { en: `Base: ${current.base}`, ru: `База: ${current.ru ?? current.base}` }]">
        <template #crumbs>
          <button type="button" class="crumb-link" @click="emit('back')">Все предметы</button> / Сфера удачи
        </template>
        <template #icon><img v-if="chosen.icon" class="art" :src="chosen.icon" alt="" draggable="false" referrerpolicy="no-referrer"></template>
        <template #source>
          <p v-if="chosen.status === 'listed'">Или Сферой удачи из белой базы.</p>
          <div v-if="chosen.status === 'listed'" class="recipe">
            <img :src="spriteFor(current.base)" :data-peek="current.base" :alt="current.base" draggable="false">
            + <img :src="spriteFor('Orb of Chance')" data-peek="Orb of Chance" alt="Сфера удачи" draggable="false">
            <ArrowRight :size="20" />
            <img v-if="chosen.icon" :src="chosen.icon" alt="" draggable="false" referrerpolicy="no-referrer">
          </div>
        </template>
        <template #price><PriceLine :divines="chosen.price" :rates="rates" :fetched-at="fetchedAt" /></template>
        <template #useful>
          <ChanceEvidence :status="chosen.status" />
          <p v-if="chosen.report">{{ chosen.report.note }} <a :href="chosen.report.url" target="_blank" rel="noopener">Reddit ↗</a></p>
          <p>Шанс успеха неизвестен. Цена по poe.ninja не отражает вероятность.</p>
          <button v-if="current.rule" class="edit" @click="emit('edit', { name: current.base, rule: current.rule })">Правило базы №{{ current.rule.id }} →</button>
        </template>
      </ItemSidebar>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { TierItem } from '../../market/price-tiers.ts';
import type { CatalogItem } from '../../shared/catalog/catalog.ts';

import { ArrowRight, ListChecks, Search } from 'lucide-vue-next';
import { computed, ref, useTemplateRef, watch } from 'vue';
import { items as prices, fetchedAt } from '../../shared/data/uniques.json';
import { chanceStatus, evidence, reportFor } from './chance-evidence.ts';
import { iconSources } from '../../shared/catalog/unique-art.ts';
import { readItem } from '../../app/router.ts';
import { slug } from '../../shared/catalog/slug.ts';
import { expensiveBases, recipes, saveBases, selectedBases, topPrice } from './chance-preset.ts';
import { itemLink } from '../../shared/catalog/catalog-route.ts';

import guideData from '../../shared/data/unique-guide.json';
import ChanceEvidence from './ChanceEvidence.vue';
import { uniqueSource } from '../../shared/item/item-source.ts';
import CatalogPrice from '../../shared/components/CatalogPrice.vue';
import ItemSidebar from '../../shared/item/ItemSidebar.vue';
import PriceLine from '../../shared/item/PriceLine.vue';
import StatCard from '../../shared/components/StatCard.vue';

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
    const lines = item?.mods.map((mod) => ({ en: mod, ru: translations[mod] })) ?? [];

    return { name, report: reportFor(base, name), status: chanceStatus(base, name), guide, lines, price: item?.price, icon: item?.icon ? iconSources(item.icon)[0] : undefined };
  });

  const listed = targets.filter((target) => target.status === 'listed');

  return { base, targets, listed: listed.length > 0, ru: targets[0].guide?.base };
});
const jackpot = catalog.flatMap(row => row.targets.filter(target => target.status === 'listed')).sort((a, b) => (b.price ?? 0) - (a.price ?? 0))[0];
const rows = computed(() => {
  const term = query.value.trim().toLowerCase();

  return catalog.flatMap((row) => {
    const match = row.targets.find((target) =>
      [row.base, row.ru, target.name, target.guide?.title].join(' ').toLowerCase().includes(term));
    const rule = props.items.find((item) => item.name === row.base)?.rules.find((entry) => entry.header.startsWith('Show'));

    return match ? [{ ...row, match, rule }] : [];
  }).sort((a, b) => topPrice(b.base) - topPrice(a.base));
});

// A link to a unique opens it, on start and while the page is already open.
watch(readItem, (key) => {
  const name = key && catalog.flatMap((row) => row.targets).find((target) => slug(target.name) === slug(key))?.name;
  if (name)
    selected.value = name;
}, { immediate: true });

const current = computed(() => rows.value.find((row) => row.targets.some((target) => target.name === selected.value)) ?? rows.value[0]);
const chosen = computed(() => current.value?.targets.find((target) => target.name === selected.value) ?? current.value?.match);

defineExpose({ focus: () => search.value?.select() });
</script>

<style scoped src="./chance.css"></style>
