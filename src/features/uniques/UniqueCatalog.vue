<template>
  <section class="uniques">
    <header class="page-body">
      <div class="title page-head">
        <h1>{{ category || 'Уникальные' }}</h1><span aria-live="polite">{{ results.length }} из {{ catalog.length }}</span>
        <div class="tier-buttons" role="group" :aria-label="basis">
          <button v-for="tier in availableTiers" :key="tier" :aria-pressed="marketFilter === tier" @click="marketFilter = marketFilter === tier ? '' : tier">
            {{ tier }}
          </button>
        </div>
        <button class="return" @click="emit('back')">← Все предметы</button>
      </div>
      <div class="options">
        <label class="search-box">
          <Search :size="18" />
          <input ref="search" v-model="query" type="search" placeholder="Название, свойство, слот или босс" aria-label="Поиск уникальных предметов" @keydown="navigate">
          <kbd>/</kbd>
        </label>
        <select v-model="basis" class="desktop-filter" aria-label="Источник тира" @change="marketFilter = ''">
          <option>Тир по рынку</option>
          <option>Архив Wiki до 1.0</option>
        </select>
        <select v-model="marketFilter" class="desktop-filter" :aria-label="basis">
          <option value="">Все тиры · {{ tierCounts.total }}</option>
          <option v-for="tier in availableTiers" :key="tier" :value="tier">{{ tier }} · {{ tierCounts.byTier.get(tier) ?? 0 }}</option>
          <option value="?">Без оценки · {{ tierCounts.byTier.get('?') ?? 0 }}</option>
        </select>
        <select v-model="chanceFilter" class="desktop-filter" aria-label="Сфера удачи">
          <option value="">Сфера удачи</option>
          <option v-for="(description, status) in evidence" :key="status" :value="status">{{ description[0] }}</option>
        </select>
        <select v-model="sortMode" aria-label="Сортировка">
          <option v-for="mode in modes" :key="mode">{{ mode }}</option>
        </select>
        <button class="mobile-filter" type="button" aria-haspopup="dialog" aria-controls="unique-filters" @click="filterDialog?.showModal()">
          <SlidersHorizontal :size="16" aria-hidden="true" /> Фильтры <b v-if="filterCount">{{ filterCount }}</b>
        </button>
        <button class="toggle desktop-filter" aria-controls="unique-slots" :aria-expanded="showSlots" :title="showSlots ? 'Скрыть категории' : 'Показать категории'" @click="showSlots = !showSlots">
          <LayoutGrid :size="16" /> Категории <ChevronDown :size="13" />
        </button>
      </div>
      <div v-show="showSlots" id="unique-slots" class="choices" role="group" aria-label="Категории уникальных предметов">
        <button  aria-label="Все категории" :aria-pressed="!category" @click="category = ''">
          <LayoutGrid :size="21" /><small>{{ filtered.length }}</small>
        </button>
        <button v-for="slot in slots" :key="slot.name" :aria-label="slot.name"
          :aria-pressed="category === slot.name" @click="category = category === slot.name ? '' : slot.name">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="slot.icon" />
          </svg>
          <small>{{ counts.get(slot.name) ?? 0 }}</small>
        </button>
      </div>
      <div v-if="category || marketFilter" class="active-chips">
        <button v-if="category" type="button" @click="category = ''">{{ category }}<X :size="15" aria-hidden="true" /></button>
        <button v-if="marketFilter" type="button" @click="marketFilter = ''">{{ marketFilter }}<X :size="15" aria-hidden="true" /></button>
      </div>
      <dialog id="unique-filters" ref="filterDialog" class="unique-filter-dialog" aria-label="Фильтры" @click.self="filterDialog?.close()">
        <div class="filter-heading"><h2>Фильтры</h2><button type="button" aria-label="Закрыть фильтры" @click="filterDialog?.close()"><X :size="20" /></button></div>
        <p class="filter-label">Категории</p>
        <div class="filter-categories" role="group" aria-label="Категории уникальных предметов">
          <button type="button" :aria-pressed="!category" @click="selectSlot('')"><LayoutGrid :size="19" /><span>Все категории</span><small>{{ filtered.length }}</small></button>
          <button v-for="slot in slots" :key="slot.name" type="button" :aria-pressed="category === slot.name" @click="selectSlot(slot.name)">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="slot.icon" /></svg>
            <span>{{ slot.name }}</span><small>{{ counts.get(slot.name) ?? 0 }}</small>
          </button>
        </div>
        <div class="filter-settings">
          <label>Источник тира<select v-model="basis" @change="marketFilter = ''"><option>Тир по рынку</option><option>Архив Wiki до 1.0</option></select></label>
          <label>Рыночный тир<select v-model="marketFilter"><option value="">Все тиры</option><option v-for="tier in availableTiers" :key="tier" :value="tier">{{ tier }} · {{ tierCounts.byTier.get(tier) ?? 0 }}</option><option value="?">Без оценки</option></select></label>
          <label>Сфера удачи<select v-model="chanceFilter"><option value="">Любой статус</option><option v-for="(description, status) in evidence" :key="status" :value="status">{{ description[0] }}</option></select></label>
        </div>
        <div class="filter-actions">
          <button type="button" @click="clearMobileFilters">Сбросить фильтры</button>
          <button type="button" class="button primary" @click="filterDialog?.close()">Показать предметы <span>· {{ results.length }}</span></button>
        </div>
      </dialog>
    </header>
    <div ref="list" class="ranking">
      <button v-for="item in shown" :key="item.id" :data-peek="item.name" data-peek-unique class="entry" :data-forge="item.forge" :aria-pressed="current === item" @click="choose(item)">
        <span v-if="tierOf(item) !== '?'" class="tier" :class="{ mythic: tierOf(item) === 'T0' }">≈{{ tierOf(item) }}</span>
        <span class="art">
          <img draggable="false" :src="item.sources[0]" loading="lazy" alt="" referrerpolicy="no-referrer" :style="{ '--w': item.cells.w, '--h': item.cells.h }" @error="nextIcon($event, item.sources)">
        </span>
        <b>{{ item.name }}</b>
        <small>{{ item.baseName }} {{ item.variant }}</small>
        <span v-if="item.chance === 'conflict'" class="chance-warning">Сфера · спорно</span>
        <span v-if="item.chance === 'blocked'" class="chance-warning blocked">Сфера · отказ</span>
        <span v-if="item.forge" class="forge-label">{{ item.forgeLabel }}</span>
        <span class="estimate">≈ <CatalogPrice compact :divines="item.price" :rates="rates" /></span>
      </button>
      <div v-if="shown.length < results.length" :ref="more" class="more" />
      <p v-if="!results.length" class="empty">Совпадений нет. <button @click="reset">Сбросить фильтры</button></p>
    </div>
    <aside v-if="current" :key="current.id" :class="{ opened }">
      <button class="back" @click="opened = false">← К списку</button>
      <ItemSidebar :name="{ en: current.name, ru: current.guide?.title }" :facts="uniqueFacts" :lines="current.effects" :source="whereFrom(current)"
        :share-url="shareUrl(current)" :db-path="current.guide?.url">
        <template #crumbs>
          <button type="button" class="crumb-link" @click="category = current.category">{{ current.category }}</button>
        </template>
        <template #icon>
          <span v-if="current.forge" class="forge-label" :data-forge="current.forge">{{ current.forgeLabel }}</span>
          <img draggable="false" :src="current.sources[0]" alt="" referrerpolicy="no-referrer" :style="{ '--w': current.cells.w, '--h': current.cells.h }" @error="nextIcon($event, current.sources)">
        </template>
        <template v-if="current.forge || current.sighting" #source>
          <p v-if="current.forge"><a href="https://poe2db.tw/us/Runeforging" target="_blank" rel="noopener">Таблица баз ковки ↗</a></p>
          <p v-else-if="current.sighting"><a :href="current.sighting.url" target="_blank" rel="noopener">Reddit ↗</a></p>
        </template>
        <template v-if="!current.effects.length" #about><p>Нет описания</p></template>
        <template #price>
          <PriceLine :divines="current.price" :rates="rates" :fetched-at="fetchedAt" />
        </template>
        <template #useful>
          <ChanceEvidence :status="current.chance" :reference="chanceReference(current.base, current.name)" />
          <p v-if="basis === 'Архив Wiki до 1.0'" class="rarity">Архив Wiki до 1.0 ·
            <span v-if="current.drop === '?'">нет данных</span>
            <a v-else href="https://www.poe2wiki.net/wiki/Unique_item_tier" target="_blank" rel="noopener">≈ {{ current.drop }} ↗</a>
          </p>
          <details>
            <summary>Тир по рынку · {{ current.tier === '?' ? 'мало данных' : '≈' + current.tier }}</summary>
            Цена в Divine × 1 000 000 / число объявлений. Пороги от T4 до T0 — 2, 10, 100, 1 000 и 100 000. Ниже 2 — T5.
            Оценка зависит от спроса и не определяет шанс выпадения. Нужно хотя бы 10 объявлений.
          </details>
        </template>
      </ItemSidebar>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy.ts';

import { useShown } from '#shared/use-shown.ts';
import { iconPayload, iconSources, nextIcon } from '#shared/catalog/unique-art.ts';
import { slug } from '#shared/catalog/slug.ts';
import { readItem, readView, router } from '#app/router.ts';
import { itemLink, viewPath } from '#shared/catalog/catalog-route.ts';
import { ChevronDown, LayoutGrid, Search, SlidersHorizontal, X } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { items, fetchedAt } from '#shared/data/uniques.json';
import { readStudioState, writeStudioState } from '#shared/studio/use-studio-state.ts';
import { createModTranslator } from '#shared/catalog/unique-mods.ts';
import { uniqueSource } from '#shared/item/item-source.ts';
import { chanceReference, chanceStatus, evidence, reportFor } from '#features/chance/chance-evidence.ts';

import slotIcons from '#shared/data/slot-icons.json';
import guideData from '#shared/data/unique-guide.json';
import dropTiers from './data/unique-drop-tiers.json';
import ChanceEvidence from '#features/chance/ChanceEvidence.vue';
import CatalogPrice from '#shared/components/CatalogPrice.vue';
import ItemSidebar from '#shared/item/ItemSidebar.vue';
import PriceLine from '#shared/item/PriceLine.vue';

defineProps<{ rates: ExchangeRates | undefined }>();
const emit = defineEmits<{ back: [] }>();
const guides = new Map(Object.entries(guideData));
const equipment = items.filter((item) => !['Скрижали', 'Реликвии', 'Карты'].includes(item.category));
const tierByBase = new Map(Object.entries(dropTiers));
// Filters are restored from localStorage, so a page reload keeps the view the user chose.
const savedView = readStudioState().uniqueView ?? {};
const modes = ['По тиру', 'По имени', 'Сначала дорогие', 'Сначала дешёвые'] as const;
const bases = ['Тир по рынку', 'Архив Wiki до 1.0'] as const;
const chanceFilter = ref('');
const showSlots = ref(savedView.showSlots ?? true);
const basis = ref<typeof bases[number]>(bases.find((name) => name === savedView.basis) ?? 'Тир по рынку');
const marketTiers = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5'];
const availableTiers = computed(() => basis.value === 'Тир по рынку' ? marketTiers : ['T0', 'T0–T1', 'T1', 'Mythic', 'T5']);
const marketFilter = ref(savedView.basis === basis.value ? savedView.marketFilter ?? '' : '');
const sortMode = ref<typeof modes[number]>(modes.find((name) => name === savedView.sortMode) ?? 'Сначала дорогие');
const query = ref(savedView.query ?? '');
const category = ref(savedView.category ?? '');

watch([showSlots, basis, marketFilter, sortMode, query, category], () => {
  writeStudioState({
    uniqueView: {
      showSlots: showSlots.value,
      basis: basis.value,
      marketFilter: marketFilter.value,
      sortMode: sortMode.value,
      query: query.value,
      category: category.value,
    },
  });
});

const opened = ref(false);
const selected = ref(-1);
const search = useTemplateRef<HTMLInputElement>('search');
const list = useTemplateRef<HTMLElement>('list');
const filterDialog = useTemplateRef<HTMLDialogElement>('filterDialog');
const filterCount = computed(() => Number(Boolean(category.value)) + Number(Boolean(marketFilter.value)) + Number(Boolean(chanceFilter.value)) + Number(basis.value !== 'Тир по рынку'));

function selectSlot(name: string): void {
  category.value = name;
  filterDialog.value?.close();
}

function clearMobileFilters(): void {
  category.value = '';
  marketFilter.value = '';
  chanceFilter.value = '';
  basis.value = 'Тир по рынку';
}

function marketTier(price: number, listings: number): string {
  if (listings < 10 || price <= 0 || !Number.isFinite(price + listings))
    return '?';

  const index = price * 1_000_000 / listings;
  const thresholds = [100_000, 1000, 100, 10, 2, 0];

  return marketTiers[thresholds.findIndex((threshold) => index >= threshold)];
}

const translateMod = createModTranslator(guides.values());

const catalog = equipment.map((item, id) => {
  const key = item.name + ' ' + item.base;
  const guide = guides.get(key);
  const forge = /^(Runemastered|Runeforged) /u.exec(item.base)?.[1];
  const forgeLabel = forge === 'Runemastered' ? 'Улучшено' : forge ? 'Перековано' : '';
  const baseName = forge ? item.base.slice(forge.length + 1) : item.base;
  const category = guide?.slot ?? guides.get(item.name + ' ' + baseName)?.slot ?? item.category;
  const report = reportFor(item.base, item.name);
  // A player report that names a place replaces the source; «unknown place» does not.
  const sighting = report?.note.startsWith('Место дропа неизвестно') ? undefined : report;
  const chance = chanceStatus(item.base, item.name);
  const source = forge ? '' : guide?.source;
  const effects = item.mods.map((en) => ({ en, ru: translateMod(en, guide?.mods) }));

  return {
    ...item,
    sources: iconSources(item.icon),
    cells: iconCells(item.icon),
    category,
    effects,
    forge,
    forgeLabel,
    report,
    sighting,
    chance,
    source,
    baseName,
    guide,
    id,
    tier: marketTier(item.price, item.listings),
    drop: item.name === 'The Fallen Formation' ? '?' : tierByBase.get(key) ?? '?',
    text: [report?.note, forgeLabel, item.name, item.base, item.variant, category, guide?.title, guide?.base, source, ...effects.map((mod) => mod.ru), ...item.mods].join(' ').toLowerCase(),
  };
});
const categories = [...new Set(catalog.map((item) => item.category))].sort((a, b) => a.localeCompare(b, 'ru'));
const icons = new Map(Object.entries(slotIcons));
const slots = categories.map((name) => ({ name, icon: icons.get(name) ?? 'M3 12L12 3L21 12L12 21Z' }));
type Unique = typeof catalog[number];

// PoE2DB serves the same art at 108–212px, while poe.ninja sends 47–94px.
function iconCells(icon: string): { w: number, h: number } {
  const { w, h } = iconPayload(icon);

  return { w: w ?? 1, h: h ?? 1 };
}

// Items are linked by name and base, because the numeric id changes with each snapshot.
function itemKey(item: Unique): string {
  return `${item.name} ${item.base}`;
}

// A link to a unique opens its card, on start and while the page is already open.
watch(() => readView().group === slug('Уникальные') ? readItem() : undefined, (key) => {
  const index = key ? catalog.findIndex((item) => slug(itemKey(item)) === slug(key)) : -1;
  // Варианты с тем же именем и базой делят один адрес: выбранный вариант остаётся.
  const shown = catalog[selected.value];
  if (index < 0 || (shown && slug(itemKey(shown)) === slug(itemKey(catalog[index]))))
    return;

  opened.value = true;
  selected.value = index;
}, { immediate: true });

function whereFrom(item: Unique): string {
  if (item.forge)
    return 'Рунная ковка обычной версии (Runeforging)';

  return item.sighting?.note ?? uniqueSource(item.source);
}

function shareUrl(item: Unique): string {
  return itemLink(itemKey(item), 'Уникальные');
}

const uniqueFacts = computed(() => {
  const item = current.value;
  if (item === undefined)
    return [];

  const facts = [{ en: item.base, ru: item.guide?.base }, { en: 'Unique item', ru: 'Уникальный предмет' }];
  if (item.variant)
    facts.push({ en: item.variant, ru: item.variant });

  return facts;
});

function tierOf(item: Unique): string {
  return basis.value === 'Тир по рынку' ? item.tier : item.drop;
}

function score(item: Unique): number {
  if (sortMode.value === 'Сначала дорогие' || sortMode.value === 'Сначала дешёвые') {
    if (!(item.price > 0))
      return Infinity;

    return sortMode.value === 'Сначала дорогие' ? -item.price : item.price;
  }

  return sortMode.value === 'По имени' || tierOf(item) === '?' ? availableTiers.value.length : availableTiers.value.indexOf(tierOf(item));
}

const matches = computed(() => {
  const terms = query.value.toLowerCase().trim().split(/\s+/u);

  return catalog.filter((item) => (!chanceFilter.value || item.chance === chanceFilter.value) && terms.every((term) => item.text.includes(term)));
});
const tierCounts = computed(() => {
  const byTier = new Map<string, number>();
  let total = 0;

  for (const item of matches.value) {
    if (category.value && item.category !== category.value)
      continue;

    const tier = tierOf(item);
    byTier.set(tier, (byTier.get(tier) ?? 0) + 1);
    total++;
  }

  return { byTier, total };
});
const filtered = computed(() => matches.value.filter((item) => !marketFilter.value || tierOf(item) === marketFilter.value));
const counts = computed(() => {
  const totals = new Map<string, number>();

  for (const item of filtered.value)
    totals.set(item.category, (totals.get(item.category) ?? 0) + 1);

  return totals;
});
const results = computed(() => filtered.value
  .filter((item) => !category.value || item.category === category.value)
  .sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name)));
const current = computed(() => results.value.find((item) => item.id === selected.value) ?? results.value[0]);

const { shown, more } = useShown(results, () => current.value, [results]);
watch(results, () => {
  selected.value = -1;
  opened.value = false;
  list.value?.scrollTo(0, 0);
  list.value?.parentElement?.scrollTo(0, 0);
});

function reset(): void {
  chanceFilter.value = '';
  query.value = '';
  category.value = '';
  marketFilter.value = '';
}

function choose(item: Unique): void {
  selected.value = item.id;
  opened.value = true;
  void router.replace(viewPath('Уникальные', '', itemKey(item)));
}

function navigate(event: KeyboardEvent): void {
  if (event.isComposing)
    return;

  if (event.key === 'Enter' && current.value)
    choose(current.value);

  if (event.key === 'Escape')
    opened.value = false;

  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    return;

  event.preventDefault();
  const rows = results.value;
  if (rows.length === 0)
    return;

  const index = rows.indexOf(current.value);
  const step = event.key === 'ArrowDown' ? 1 : -1;
  selected.value = rows[(index + step + rows.length) % rows.length].id;
  void nextTick(() => list.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }));
}

defineExpose({ focus: () => {
  opened.value = false;
  void nextTick(() => search.value?.select());
} });
</script>

<style scoped src="./unique-catalog.css"></style>
<style scoped src="#shared/styles/slot-choices.css"></style>
