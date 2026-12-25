<template>
  <main class="catalog" :class="{ inspecting }">
    <nav aria-label="Категории предметов" class="shelf">
      <h2><Gem :size="23" /> Loot Studio</h2>
      <p v-if="commit" class="version">
        <a :href="`https://github.com/thisVioletHydra/let_me_in_filter/commit/${commit.hash}`" target="_blank" rel="noopener" title="Последнее обновление сайта">{{ commit.hash }}</a>
        · <time :datetime="commit.date">{{ updatedAt }}</time>
      </p>
      <button v-for="entry in shortcuts" :key="entry.name" :aria-pressed="group === entry.name" @click="open(entry.name)">
        <component :is="entry.icon" :size="17" />{{ entry.name }}<small>{{ entry.count }}</small>
      </button>
      <button class="unique-link" :aria-pressed="group === 'Уникальные'" @click="open('Уникальные')">
        <Shield :size="18" /> Уникальные
      </button>
      <button :aria-pressed="magic" @click="open('Магические базы')"><WandSparkles :size="18" /> Магические базы</button>
      <button :aria-pressed="group === 'Diamond Jewels'" @click="open('Diamond Jewels')"><Diamond :size="18" /> Diamond Jewels</button>
      <button :aria-pressed="group === 'Таблички'" @click="open('Таблички')"><Layers :size="18" /> Таблички</button>
      <button :aria-pressed="sockets" @click="open('Лишние дырки')"><CircleDot :size="18" /> Лишние дырки</button>
      <button :aria-pressed="progression" @click="open('Уровни карт')"><ChartNoAxesColumnIncreasing :size="18" /> Что скрыто на картах</button>
      <button :aria-pressed="group === 'Экипировка'" @click="open('Экипировка')"><img v-if="spriteFor('Orb of Chance')" :src="spriteFor('Orb of Chance')" alt="" draggable="false"><Gem v-else :size="18" />Сфера удачи</button>
      <div v-if="group === 'Экипировка' && equipment" class="subgroups">
        <button v-for="label in groups.get(group)?.labels" :key="label" :aria-pressed="category === label" @click="openCategory(label)">{{ label }}</button>
      </div>
      <button :aria-pressed="kulemak" @click="open('Кольцо Кулемака')"><img :src="ringIcon" alt="" draggable="false">Кольцо Кулемака</button>
      <button :aria-pressed="diamond" @click="open('Алмаз суверена')"><img :src="diamondIcon" alt="" draggable="false">Алмаз суверена</button>
      <button :aria-pressed="group === 'Стратегии фарма'" @click="open('Стратегии фарма')"><Flame :size="18" /> Стратегии фарма</button>
      <h3>Категории</h3>
      <template v-for="[name, entries] in categories" :key="name">
        <button :aria-pressed="group === name" @click="toggleGroup(name)">
          <img draggable="false" v-if="spriteFor(entries.icon)" :src="spriteFor(entries.icon)" alt=""><Gem v-else :size="18" />
          {{ name }}<small>{{ entries.count }}</small>
        </button>
        <div v-if="group === name && folded !== name && entries.labels.size > 1" class="subgroups">
          <button v-for="label in entries.labels" :key="label" :aria-pressed="category === label" @click="openCategory(label)">{{ label }}</button>
        </div>
      </template>
      <hr>
      <button :aria-pressed="metrics" @click="open('Метрики')"><Activity :size="18" /> Метрики</button>
    </nav>
    <MetricsPage v-if="metrics" :market-fetched="market?.fetchedAt" :categories="categories.map(([name]) => name)" @back="browse('Все предметы'); reset()" @open="openMetric" />
    <UniqueCatalog v-if="group === 'Уникальные'" ref="uniques" :rates="rates" @back="browse('Все предметы'); reset()" />
    <KulemakRing v-if="kulemak" :icon="ringIcon" :rates="rates" @back="browse('Все предметы'); reset()" />
    <AffinityJewel v-if="diamond" :icon="diamondIcon" :rates="rates" @back="browse('Все предметы'); reset()" />
    <FarmGuides v-model="category" :market="market" :rates="rates" v-if="group === 'Стратегии фарма'" :known="new Set(items.map((item) => item.name))" :sprite-for="spriteFor" @back="browse('Все предметы'); reset()" @open="openItem" />
    <TabletMods v-if="group === 'Таблички'" @back="browse('Все предметы'); reset()" @strategy="(id) => { open('Стратегии фарма'); category = id; }" />
    <MagicBases v-if="magic" :market="market" :sprite-for="spriteFor" :league="market?.league" @back="browse('Все предметы'); reset()" />
    <Jewels v-if="group === 'Diamond Jewels'" v-model="category" :market="market" :sprite-for="spriteFor" :league="market?.league" @back="browse('Все предметы'); reset()" />
    <ExtraSockets v-if="sockets" :league="market?.league" :rules="rules" @back="browse('Все предметы'); reset()" />
    <AreaProgression v-if="progression" ref="areaView" :rules="rules" :sprite-for="spriteFor" @back="browse('Все предметы'); reset()" />
    <ChanceCatalog v-if="chance" ref="chanceView" :items="items" :rates="rates" :sprite-for="spriteFor" @equipment="equipment = true; reset()" @back="browse('Все предметы'); reset()" @edit="emit('edit', $event)" />
    <section v-show="group !== 'Уникальные' && !chance && !magic && !sockets && !progression && !kulemak && !diamond && group !== 'Стратегии фарма' && group !== 'Таблички' && group !== 'Diamond Jewels' && !metrics" class="collection page-body">
      <div class="heading page-head">
        <select v-model="group" aria-label="Категория" @change="browse(group)">
          <option>Уникальные</option><option>Магические базы</option><option>Diamond Jewels</option><option>Лишние дырки</option><option>Таблички</option><option>Стратегии фарма</option><option value="Экипировка">Сфера удачи</option><option>Кольцо Кулемака</option><option>Алмаз суверена</option><option value="Уровни карт">Что скрыто на картах</option><option>Метрики</option>
          <option v-for="name in [...shortcuts.map(entry => entry.name), ...categories.map(([key]) => key)]" :key="name" :value="name">{{ name }}</option>
        </select>
        <h1>{{ category || group }}</h1><small aria-live="polite">{{ results.length }}</small>
        <div class="views">
          <button v-if="equipment && group === 'Экипировка'" @click="equipment = false">Сфера удачи</button>
          <select v-if="group !== 'Недавние'" v-model="order" aria-label="Сортировка по цене">
            <option value="desc">Сначала дорогие</option>
            <option value="asc">Сначала дешёвые</option>
          </select>
          <button aria-label="Сетка" :aria-pressed="!list" @click="list = false"><LayoutGrid :size="17" /></button>
          <button aria-label="Список" :aria-pressed="list" @click="list = true"><List :size="19" /></button>
        </div>
      </div>
      <label class="lookup">
        <Search :size="19" />
        <input ref="field" v-model="query" type="search" placeholder="Название, эффект или число…" aria-label="Поиск по каталогу" aria-keyshortcuts="/" @keydown="navigate">
        <kbd v-if="!query">/</kbd>
      </label>
      <div class="filters">
        <select v-if="(groups.get(group)?.labels.size ?? 0) > 1" v-model="category" class="mobile-category" aria-label="Подкатегория" @change="effect = ''">
          <option value="">Все подкатегории</option><option v-for="label in groups.get(group)?.labels" :key="label">{{ label }}</option>
        </select>
        <select v-model="tier" aria-label="Рыночный тир">
          <option value="">Все тиры</option><option v-for="value in tiers" :key="value">{{ value }}</option>
        </select>
        <select v-model="status" aria-label="Видимость">
          <option value="">Любой статус</option><option value="show">Показ</option><option value="hide">Скрытие</option><option value="off">Выкл.</option><option value="none">Без привязки</option>
        </select>
        <button v-for="tag in effects" :key="tag" :aria-pressed="effect === tag" @click="effect = effect === tag ? '' : tag">{{ tag }}</button>
        <button v-if="tier || status || effect || query" class="clear" @click="reset">Сбросить</button>
      </div>
      <div v-if="results.length" ref="tiles" class="tiles" :class="{ rows: list || terms.length > 0 }">
        <button v-for="item in results" :key="item.name" :aria-pressed="current?.name === item.name" @click="choose(item)">
          <img draggable="false" v-if="spriteFor(item.name)" v-catalog-icon="spriteFor(item.name)" :data-src="spriteFor(item.name)" width="54" height="54" alt=""><Gem v-else :size="28" />
          <span><b>{{ item.name }}</b><small>{{ item.info?.ru || item.label }}<template v-if="item.level"> · ур. {{ item.level }}</template></small>
            <em v-if="terms.length">{{ matchingLine([...item.lines, ...item.enLines], terms) }}</em>
          </span>
          <small v-if="item.price === undefined && item.info?.priceNote" class="tile-quote">{{ item.info.priceNote }}</small>
          <CatalogPrice v-else compact class="tile-quote" :divines="item.price" :rates="rates" />
          <Star v-if="favorites.includes(item.name)" class="star" :size="14" fill="currentColor" />
          <strong v-if="item.tier" :style="{ color: item.color }">{{ item.tier }}</strong>
        </button>
      </div>
      <div v-else class="empty">
        <h2>{{ group === 'Избранное' && !favorites.length ? 'Отметь предмет звёздочкой' : 'Нет подходящих предметов' }}</h2>
        <button class="button" @click="browse('Все предметы'); reset()">Все предметы</button>
      </div>
    </section>
    <aside v-if="!metrics && group !== 'Стратегии фарма' && group !== 'Таблички' && group !== 'Diamond Jewels' && current && !chance && !magic && !sockets && !progression && !kulemak && !diamond" class="detail" :key="current.name">
      <div class="heading">
        <button class="back" @click="inspecting = false"><ChevronLeft :size="18" /> Назад</button>
        <ItemCrumbs :group="current.group" :label="current.label" @open="openCrumb(current, $event)" />
        <button class="favorite" aria-label="В избранное" :aria-pressed="favorites.includes(current.name)" @click="favorite(current.name)"><Star :size="19" /></button>
      </div>
      <img draggable="false" v-if="spriteFor(current.name)" class="portrait" :src="spriteFor(current.name)" alt="">
      <h1 class="pair"><span lang="en">{{ current.name }}</span><span lang="ru">{{ current.info?.ru }}</span></h1>
      <p class="pair"><span lang="en">{{ current.en?.kind }}</span><span lang="ru">{{ current.info?.kind }}</span></p>
      <p v-if="current.level">Уровень камня {{ current.level }}</p>
      <p v-if="current.info?.requires || current.en?.requires" class="pair"><span lang="en">{{ current.en?.requires }}</span><span lang="ru">{{ current.info?.requires }}</span></p>
      <div v-if="current.enLines.length === current.lines.length" class="stats">
        <p v-for="(line, index) in current.lines" :key="line" class="pair" :class="{ hit: terms.length && line === matchingLine(current.lines, terms) }">
          <span lang="en">{{ current.enLines[index] }}</span><span lang="ru">{{ line }}</span>
        </p>
      </div>
      <div v-else class="stats">
        <p v-for="line in current.enLines" :key="line" lang="en">{{ line }}</p>
        <p v-for="line in current.lines" :key="line" lang="ru" :class="{ hit: terms.length && line === matchingLine(current.lines, terms) }">{{ line }}</p>
      </div>
      <p v-if="current.price === undefined && !current.info?.priceNote">Рыночной цены в снимке нет.</p>
      <CatalogRules :rates="rates" :item="current" :rules="rules" :library="library" :market="market" @edit="emit('edit', $event)" />
      <template v-if="similar.length">
        <h3>Похожие предметы</h3>
        <button v-for="item in similar" :key="item.name" class="related" @click="choose(item)">
          <img draggable="false" v-if="spriteFor(item.name)" :src="spriteFor(item.name)" alt="">{{ item.name }}
        </button>
      </template>
    </aside>
  </main>
</template>

<script setup lang="ts">
import type { ExchangeRates } from '#market/economy';
import type { Market } from '#market/snapshot';
import type { Rule } from '#filter/core/studio';
import type { TierItem } from '../../market/price-tiers.ts';
import type { useRuleLibrary } from '../../composables/use-rule-library.ts';
import type { CatalogItem } from '../../studio/catalog.ts';

import { Activity, ChartNoAxesColumnIncreasing, ChevronLeft, CircleDot, Clock3, Diamond, Flame, Gem, Layers, LayoutGrid, List, Search, Shield, Star, WandSparkles } from 'lucide-vue-next';
import { defineAsyncComponent, computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { marketGroup } from '#filter/core/studio';
import { useCatalogHistory } from '../../composables/use-catalog-history.ts';
import { catalogGroups, comparePrices, tiers, tierRank, catalogPrice, catalogItems, gemLevel, matchingLine, searchTerms } from '../../studio/catalog.ts';
import { vCatalogIcon } from '../../studio/catalog-icon.ts';
import { parseLookup } from '../../studio/extractor.ts';
import { prefetchSections } from './prefetch-sections.ts';
import { paint, rgb } from '../../studio/studio-look.ts';

import { readStudioState, writeStudioState } from '../../composables/use-studio-state.ts';
import { useCatalogView } from '../../composables/use-catalog-view.ts';
import CatalogPrice from './CatalogPrice.vue';
import CatalogRules from './CatalogRules.vue';
import ItemCrumbs from './ItemCrumbs.vue';
import UniquesError from './UniquesError.vue';
import UniquesLoading from './UniquesLoading.vue';

import commit from 'virtual:studio-commit';

const updatedAt = commit
  ? new Date(commit.date).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : '';

const props = defineProps<{
  rates: ExchangeRates | undefined,
  market: Market | undefined,
  rules: Rule[],
  library: ReturnType<typeof useRuleLibrary>,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ edit: [item: TierItem] }>();
// After a deploy, an open tab can request a chunk name that no longer exists.
// Reload once per session to pick up the new build; a second failure shows a message instead.
const reloadKey = 'loot.chunk-reload';
const UniqueCatalog = defineAsyncComponent({
  loader: () => import('./UniqueCatalog.vue'),
  loadingComponent: UniquesLoading,
  errorComponent: UniquesError,
  delay: 0,
  onError: (_error, retry, fail, attempts) => {
    if (attempts <= 1) {
      retry();

      return;
    }

    if (sessionStorage.getItem(reloadKey) === null) {
      sessionStorage.setItem(reloadKey, '1');
      window.location.reload();

      return;
    }

    fail();
  },
});
const MagicBases = defineAsyncComponent(() => import('../crafting/MagicBases.vue'));
const Jewels = defineAsyncComponent(() => import('../crafting/Jewels.vue'));
const ExtraSockets = defineAsyncComponent(() => import('../crafting/ExtraSockets.vue'));
const MetricsPage = defineAsyncComponent(() => import('./MetricsPage.vue'));
const AreaProgression = defineAsyncComponent(() => import('./AreaProgression.vue'));
const areaView = useTemplateRef<InstanceType<typeof AreaProgression>>('areaView');
const diamondIcon = import.meta.env.BASE_URL + 'unique-icons/2DItems_Jewels_Uniques_ConquerorsDemand.webp';
const AffinityJewel = defineAsyncComponent(() => import('../rings/AffinityJewel.vue'));
const ringIcon = import.meta.env.BASE_URL + 'unique-icons/2DItems_Rings_Uniques_TokenOfPassage05.webp';
const KulemakRing = defineAsyncComponent(() => import('../rings/KulemakRing.vue'));
const FarmGuides = defineAsyncComponent(() => import('../guide/FarmGuides.vue'));
const TabletMods = defineAsyncComponent(() => import('../guide/TabletMods.vue'));
const ChanceCatalog = defineAsyncComponent(() => import('./ChanceCatalog.vue'));
const chanceView = useTemplateRef<InstanceType<typeof ChanceCatalog>>('chanceView');
const equipment = ref(false);
const uniques = useTemplateRef<InstanceType<typeof UniqueCatalog>>('uniques');
const field = useTemplateRef<HTMLInputElement>('field');
const tiles = useTemplateRef<HTMLElement>('tiles');
const query = ref('');
onMounted(prefetchSections);
const magic = computed(() => group.value === 'Магические базы');
const sockets = computed(() => group.value === 'Лишние дырки');
const progression = computed(() => group.value === 'Уровни карт');
const kulemak = computed(() => group.value === 'Кольцо Кулемака');
const diamond = computed(() => group.value === 'Алмаз суверена');
const metrics = computed(() => group.value === 'Метрики');
const chance = computed(() => group.value === 'Экипировка' && !equipment.value);
const effect = ref('');
const status = ref('');
const tier = ref('');
const order = ref<'desc' | 'asc'>('desc');
const list = ref(false);
const inspecting = ref(false);
const selected = ref('');

const { favorites, recent } = useCatalogHistory();

function tierColor(rule: Rule): string {
  const channels = rgb(rule, 'SetBorderColor');

  return Math.max(...channels.slice(0, 3)) < 100 ? '#c4d2e8' : paint(channels);
}

const items = computed(() => catalogItems(props.rules).map((item) => {
  const rule = item.rules.find((entry) => marketGroup(entry));

  return { ...item, price: catalogPrice(item, props.market), level: gemLevel(item.rules[0]), tier: rule && marketGroup(rule)?.tier, color: rule && tierColor(rule) };
}));
const groups = computed(() => catalogGroups(items.value));
const { group, category, folded } = useCatalogView(groups);
// «Сфера удачи» stands in the menu next to the other crafting goals, not among the item categories.
const categories = computed(() => [...groups.value].filter(([name]) => name !== 'Экипировка'));
const shortcuts = computed(() => [
  { name: 'Все предметы', icon: LayoutGrid, count: items.value.length },
  { name: 'Избранное', icon: Star, count: favorites.value.length },
  { name: 'Недавние', icon: Clock3, count: recent.value.length },
]);

const scoped = computed(() => {
  if (group.value === 'Избранное')
    return items.value.filter((item) => favorites.value.includes(item.name));

  if (group.value === 'Недавние')
    return items.value.filter((item) => recent.value.includes(item.name))
      .sort((a, b) => recent.value.indexOf(a.name) - recent.value.indexOf(b.name));

  if (group.value === 'Все предметы')
    return items.value;

  return items.value.filter((item) => item.group === group.value && (!category.value || category.value === item.label));
});
const mechanics = ['Снаряды', 'Цепь', 'Огонь', 'Холод', 'Молния', 'Хаос', 'Крит', 'Броня', 'Мана', 'Скорость'];
const effects = computed(() => mechanics.filter((tag) => scoped.value.some((item) => item.text.includes(searchTerms(tag)[0]))));
const terms = computed(() => {
  const raw = query.value.trim().toLowerCase();
  if (/^#\d+$/u.test(raw))
    return [];

  const words = searchTerms(raw);
  if (items.value.some((item) => words.every((word) => item.text.includes(word))))
    return words;

  return searchTerms(parseLookup(raw, props.rules).name);
});
const results = computed(() => {
  const words = [...terms.value, ...searchTerms(effect.value)];
  const ruleNumber = /^#(\d+)$/u.exec(query.value.trim());
  const matches = scoped.value.flatMap((item) => {
    if (words.some((word) => !item.text.includes(word)))
      return [];

    if (status.value === 'none')
      return !ruleNumber && !tier.value && item.rules.length === 0 ? [item] : [];

    if (!tier.value && !status.value && !ruleNumber)
      return [item];

    const rules = item.rules.filter((rule) => {
      if (ruleNumber && props.rules[Number(ruleNumber[1]) - 1] !== rule)
        return false;

      const sameTier = !tier.value || marketGroup(rule)?.tier === tier.value;

      return sameTier && (!status.value || props.library.ruleStatus(rule) === status.value);
    });

    return rules.length ? [{ ...item, rules, price: catalogPrice(item, props.market, rules[0]), level: gemLevel(rules[0]) }] : [];
  });

  // History keeps its own order: the latest item first.
  if (group.value === 'Недавние')
    return matches;

  // Items without a price go last, by market tier among themselves.
  matches.sort((a, b) => comparePrices(a.price, b.price, order.value === 'desc') || tierRank(a.tier) - tierRank(b.tier));

  if (terms.value.length === 0)
    return matches;

  const term = query.value.trim().toLowerCase();

  return matches.sort((a, b) => Number(b.title.includes(term)) - Number(a.title.includes(term)));
});
const current = computed(() => results.value.find((item) => item.name === selected.value) ?? results.value[0]);
const similar = computed(() => {
  const item = current.value;
  if (item === undefined)
    return [];

  const tags = mechanics.filter((tag) => item.text.includes(searchTerms(tag)[0]));

  return results.value.filter((other) => other.name !== item.name && other.label === item.label
    && (!tags.length || tags.some((tag) => other.text.includes(searchTerms(tag)[0])))).slice(0, 4);
});

watch([query, group, category, effect, tier, status, order], () => {
  tiles.value?.scrollTo(0, 0);
  inspecting.value = false;
  selected.value = '';
});

// A second click on the open subcategory keeps it: only another button changes the view.
function openCategory(label: string): void {
  if (category.value === label)
    return;

  category.value = label; effect.value = ''; query.value = '';
}

// The breadcrumb of the item card opens the list the item belongs to and keeps the card on it.
async function openCrumb(item: CatalogItem, label: string): Promise<void> {
  const card = inspecting.value;
  browse(item.group); reset(); folded.value = '';
  equipment.value = item.group === 'Экипировка';
  category.value = (groups.value.get(item.group)?.labels.size ?? 0) > 1 ? label : '';
  // The view watcher clears the choice, so the item is chosen again after it.
  await nextTick();
  selected.value = item.name; inspecting.value = card;
}

// A second click on the open section folds its subcategories; another click opens them again.
function toggleGroup(name: string): void {
  if (group.value !== name)
    return browse(name);

  folded.value = folded.value === name ? '' : name;
}

function open(name: string): void { if (group.value !== name) browse(name); }

function openMetric(name: string, label?: string): void {
  browse(name); reset();
  category.value = label ?? '';
}

function browse(name: string): void {
  equipment.value = false; group.value = name;
  category.value = ''; effect.value = ''; query.value = '';
  // The uniques view keeps its search over a reload; moving there through the menu starts clean.
  if (name === 'Уникальные') writeStudioState({ uniqueView: { ...readStudioState().uniqueView, query: '' } });
}

function reset(): void {
  query.value = '';
  effect.value = '';
  status.value = '';
  tier.value = '';
}

function favorite(name: string): void {
  favorites.value = favorites.value.includes(name)
    ? favorites.value.filter((item) => item !== name)
    : [...favorites.value, name];
}

function openItem(name: string): void {
  if (name === 'Grip of Kulemak') return open('Кольцо Кулемака');
  const item = items.value.find((entry) => entry.name === name);
  if (item) { browse(item.group); reset(); query.value = item.name; choose(item); }
}

function choose(item: CatalogItem): void {
  selected.value = item.name; inspecting.value = true;
  recent.value = [item.name, ...recent.value.filter((name) => name !== item.name)].slice(0, 30);
}

function navigate(event: KeyboardEvent): void {
  if (event.isComposing)
    return;

  if (event.key === 'Escape') {
    query.value = '';
    field.value?.blur();
  }

  if (current.value === undefined)
    return;

  if (event.key === 'Enter') {
    choose(current.value);
    field.value?.blur();
  }

  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    return;

  event.preventDefault();
  const index = results.value.indexOf(current.value);
  const step = event.key === 'ArrowDown' ? 1 : -1;
  selected.value = results.value[(index + step + results.value.length) % results.value.length].name;
  void nextTick(() => tiles.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }));
}

defineExpose({ openItem, openCraft: () => open('Магические базы'), openRules: () => open('Уровни карт'), focus: () => {
  inspecting.value = false;
  void nextTick(() => {
    const view = areaView.value ?? chanceView.value ?? uniques.value;
    if (view)
      view.focus();
    else
      field.value?.select();
  });
} });
</script>

<style scoped src="../../styles/catalog.css"></style>
