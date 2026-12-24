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
        <select v-model="basis" aria-label="Источник тира" @change="marketFilter = ''">
          <option>Тир по рынку</option>
          <option>Архив Wiki до 1.0</option>
        </select>
        <select v-model="marketFilter" :aria-label="basis">
          <option value="">Все тиры · {{ tierCounts.total }}</option>
          <option v-for="tier in availableTiers" :key="tier" :value="tier">{{ tier }} · {{ tierCounts.byTier.get(tier) ?? 0 }}</option>
          <option value="?">Без оценки · {{ tierCounts.byTier.get('?') ?? 0 }}</option>
        </select>
        <select v-model="chanceFilter" aria-label="Сфера удачи">
          <option value="">Сфера удачи</option>
          <option v-for="(description, status) in evidence" :key="status" :value="status">{{ description[0] }}</option>
        </select>
        <select v-model="sortMode" aria-label="Сортировка">
          <option v-for="mode in modes" :key="mode">{{ mode }}</option>
        </select>
        <button class="toggle" aria-controls="unique-slots" :aria-expanded="showSlots" :title="showSlots ? 'Скрыть категории' : 'Показать категории'" @click="showSlots = !showSlots">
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
    </header>
    <div ref="list" class="ranking">
      <button v-for="item in results" :key="item.id" class="entry" :data-forge="item.forge" :aria-pressed="current === item" @click="choose(item)">
        <span v-if="tierOf(item) !== '?'" class="tier" :class="{ mythic: tierOf(item) === 'T0' }">≈{{ tierOf(item) }}</span>
        <img draggable="false" :src="item.sources[0]" loading="lazy" alt="" referrerpolicy="no-referrer" :style="{ '--w': item.cells.w, '--h': item.cells.h }" @error="nextIcon($event, item.sources)">
        <b>{{ item.name }}</b>
        <small>{{ item.baseName }} {{ item.variant }}</small>
        <span v-if="item.chance === 'conflict'" class="chance-warning">Сфера · спорно</span>
        <span v-if="item.chance === 'blocked'" class="chance-warning blocked">Сфера · отказ</span>
        <span v-if="item.forge" class="forge-label">{{ item.forgeLabel }}</span>
        <span class="estimate">≈ <CatalogPrice compact :divines="item.price" :rates="rates" /></span>
      </button>
      <p v-if="!results.length" class="empty">Совпадений нет. <button @click="reset">Сбросить фильтры</button></p>
    </div>
    <aside v-if="current" :key="current.id" :class="{ opened }">
      <button class="back" @click="opened = false">← К списку</button>
      <div class="card-head">
        <small>{{ current.category }}</small>
        <button class="copy-link" type="button" :title="'Скопировать ссылку на предмет'" @click="copyLink(current)">
          <Link :size="14" aria-hidden="true" />{{ copyLabel }}
        </button>
      </div>
      <span v-if="current.forge" class="forge-label" :data-forge="current.forge">{{ current.forgeLabel }}</span>
      <img draggable="false" :src="current.sources[0]" alt="" referrerpolicy="no-referrer" :style="{ '--w': current.cells.w, '--h': current.cells.h }" @error="nextIcon($event, current.sources)">
      <h2 class="pair"><span lang="en">{{ current.name }}</span><span lang="ru">{{ current.guide?.title }}</span></h2>
      <p class="pair"><span lang="en">{{ current.base }}</span><span lang="ru">{{ current.guide?.base }}</span></p>
      <p v-if="current.variant">{{ current.variant }}</p>
      <p v-if="basis === 'Архив Wiki до 1.0'" class="rarity">Архив Wiki до 1.0 ·
        <span v-if="current.drop === '?'">нет данных</span>
        <a v-else href="https://www.poe2wiki.net/wiki/Unique_item_tier" target="_blank" rel="noopener">≈ {{ current.drop }} ↗</a>
      </p>
      <details>
        <summary>Тир по рынку · {{ current.tier === '?' ? 'мало данных' : '≈' + current.tier }}</summary>
        Цена в Divine × 1 000 000 / число объявлений. Пороги от T4 до T0 — 2, 10, 100, 1 000 и 100 000. Ниже 2 — T5.
        Оценка зависит от спроса и не определяет шанс выпадения. Нужно хотя бы 10 объявлений.
      </details>
      <h3>Где достать</h3>
      <p>
        <a v-if="current.forge" href="https://poe2db.tw/us/Runeforging" target="_blank" rel="noopener">Рунная ковка · таблица баз ↗</a>
        <template v-else-if="current.report">
          {{ current.report.note }}
          <a :href="current.report.url" target="_blank" rel="noopener">Reddit ↗</a>
        </template>
        <template v-else-if="current.source">{{ current.source }} · по данным Wiki</template>
        <template v-else>Источник в 1.0 не подтверждён</template>
      </p>
      <ChanceEvidence :status="current.chance" />
      <h3>Свойства</h3>
      <p v-for="(mod, index) in current.effects" :key="index" class="pair mod">
        <span lang="en">{{ mod.en }}</span><span lang="ru">{{ mod.ru || '—' }}</span>
      </p>
      <p v-if="!current.effects.length">Нет описания</p>
      <div class="price">≈ <CatalogPrice :divines="current.price" :rates="rates" /></div>
      <a :href="'https://www.poe2wiki.net/wiki/' + encodeURIComponent(current.name.replaceAll(' ', '_'))" target="_blank" rel="noopener">PoE2 Wiki ↗</a>
      <a v-if="current.guide?.url" :href="'https://poe2db.tw/ru/' + current.guide.url" target="_blank" rel="noopener">PoE2DB ↗</a>
    </aside>
  </section>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';

import { slug } from '../../studio/slug.ts';
import { ChevronDown, LayoutGrid, Link, Search } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { items } from '../../data/uniques.json';
import { readStudioState, writeStudioState } from '../../composables/use-studio-state.ts';
import { createModTranslator } from '../../studio/unique-mods.ts';
import { chanceStatus, evidence, reportFor } from '../../studio/chance-evidence.ts';

import slotIcons from '../../data/slot-icons.json';
import guideData from '../../data/unique-guide.json';
import dropTiers from '../../data/unique-drop-tiers.json';
import ChanceEvidence from './ChanceEvidence.vue';
import CatalogPrice from './CatalogPrice.vue';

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
  const chance = chanceStatus(item.base, item.name);
  const source = forge || item.name === 'The Fallen Formation' || guide?.source?.startsWith('Общий дроп') ? '' : guide?.source;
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
// The poe.ninja URL carries the art path in its base64 payload, so the PoE2DB URL can be built from it.
// The poe.ninja payload also gives the item's footprint in inventory cells (w × h).
function iconPayload(icon: string): { f?: string, w?: number, h?: number } {
  const segment = /\/image\/([^/]+)\//u.exec(icon)?.[1];
  if (segment === undefined)
    return {};

  try {
    const payload: unknown = JSON.parse(atob(segment.replaceAll('-', '+').replaceAll('_', '/')));
    const data = Array.isArray(payload) && typeof payload[2] === 'object' && payload[2] !== null ? payload[2] : {};

    return {
      f: 'f' in data && typeof data.f === 'string' ? data.f : undefined,
      w: 'w' in data && typeof data.w === 'number' ? data.w : undefined,
      h: 'h' in data && typeof data.h === 'number' ? data.h : undefined,
    };
  } catch {
    return {};
  }
}

function iconCells(icon: string): { w: number, h: number } {
  const { w, h } = iconPayload(icon);

  return { w: w ?? 1, h: h ?? 1 };
}

// Sources in order: the copy shipped with the site, PoE2DB's high-resolution art, then the poe.ninja icon.
function iconSources(icon: string): string[] {
  const { f } = iconPayload(icon);
  if (f === undefined)
    return [icon];

  return [
    `${import.meta.env.BASE_URL}unique-icons/${f.replaceAll('/', '_')}.webp`,
    `https://cdn.poe2db.tw/image/Art/${f}.webp`,
    icon,
  ];
}

function nextIcon(event: Event, sources: string[]): void {
  if (!(event.target instanceof HTMLImageElement))
    return;

  const step = Number(event.target.dataset.step ?? 0) + 1;
  if (step < sources.length) {
    event.target.dataset.step = String(step);
    event.target.src = sources[step];
  }
}

// Items are linked by name and base, because the numeric id changes with each snapshot.
function itemKey(item: Unique): string {
  return `${item.name} ${item.base}`;
}

const linkedKey = new URLSearchParams(window.location.hash.slice(1)).get('item') ?? '';
const linkedIndex = linkedKey ? catalog.findIndex((item) => itemKey(item) === linkedKey) : -1;
opened.value = linkedIndex >= 0;
selected.value = linkedIndex;

function writeItemHash(key: string | null): void {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (key)
    params.set('item', key);
  else
    params.delete('item');

  const text = params.toString();
  const hash = text ? `#${text}` : '';
  if (window.location.hash !== hash)
    window.history.replaceState(null, '', window.location.pathname + window.location.search + hash);
}

const copyState = ref<'idle' | 'copied' | 'failed'>('idle');
const copyLabel = computed(() => ({ idle: 'Скопировать ссылку', copied: 'Ссылка скопирована', failed: 'Не удалось скопировать' })[copyState.value]);

async function copyLink(item: Unique): Promise<void> {
  const params = new URLSearchParams({ group: slug('Уникальные'), item: itemKey(item) });
  const url = `${window.location.origin}${window.location.pathname}#${params.toString()}`;
  try {
    await navigator.clipboard.writeText(url);
    copyState.value = 'copied';
  } catch {
    copyState.value = 'failed';
  }

  window.setTimeout(() => {
    copyState.value = 'idle';
  }, 2000);
}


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
  writeItemHash(itemKey(item));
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

<style scoped src="../../styles/unique-catalog.css"></style>
