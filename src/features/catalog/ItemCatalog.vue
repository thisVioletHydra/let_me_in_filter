<template>
  <main class="catalog" :class="{ inspecting }">
    <dialog id="sections" ref="sections" aria-label="Разделы" @close="inDialog = false" @click.self="sections?.close()">
      <button type="button" class="close-sections" aria-label="Закрыть разделы" @click="sections?.close()"><X :size="20" /></button>
    </dialog>
    <Teleport defer to="#sections" :disabled="!inDialog">
      <CatalogShelf
        :group="group" :category="category" :folded="folded" :equipment="equipment"
        :groups="groups" :categories="categories" :shortcuts="shortcuts" :sprite-for="spriteFor"
        :ring-icon="ringIcon" :diamond-icon="diamondIcon"
        @editor="closeSections(); emit('editor')" @open="open($event); closeSections()" @toggle="toggleGroup($event); closeSections()" @subgroup="openCategory($event); closeSections()"
      />
    </Teleport>
    <HomePage v-if="group === 'Главная'" @back="backHome" />
    <MetricsPage v-if="metrics" :market-fetched="market?.fetchedAt" :categories="categories.map(([name]) => name)" @back="backHome" @open="openMetric" />
    <CraftRules v-if="group === 'Правила крафта'" v-model="category" :sprite-for="spriteFor" @back="backHome" />
    <UniqueCatalog v-if="group === 'Уникальные'" ref="uniques" :rates="rates" @back="backHome" />
    <KulemakRing v-if="kulemak" :icon="ringIcon" :rates="rates" @back="backHome" />
    <AffinityJewel v-if="group === 'Алмаз суверена'" :rates="rates" @back="backHome" />
    <FarmGuides v-model="category" :market="market" :rates="rates" v-if="group === 'Стратегии фарма'" :known="knownNames" :sprite-for="spriteFor" @back="backHome" @open="openItem" />
    <TabletMods v-model="category" v-if="group === 'Таблички'" :rates="rates" @back="backHome" />
    <SkillGems v-model="category" v-if="group === 'Камни умений'" @back="backHome" />
    <CraftEmulator v-if="group === 'Крафт'" :market="market" :sprite-for="spriteFor" @back="backHome" />
    <LevelGuide v-if="group === 'Получить 100 лвл'" :market="market" :sprite-for="spriteFor" @back="backHome" />
    <Anoints v-if="group === 'Смазка амулетов'" :market="market" :rates="rates" @back="backHome" />
    <MagicBases v-if="magic" :market="market" :sprite-for="spriteFor" :league="market?.league" @back="backHome" />
    <Jewels v-if="group === 'Алмазные самоцветы'" v-model="category" :market="market" :sprite-for="spriteFor" :league="market?.league" @back="backHome" />
    <ExtraSockets v-if="sockets" :league="market?.league" :rules="rules" @back="backHome" />
    <AreaProgression v-if="progression" ref="areaView" :rules="rules" :sprite-for="spriteFor" @back="backHome" />
    <component :is="selfContained[group]" v-if="selfContained[group]"  :key="group" v-bind="group === 'Секреты PoE' || group === 'Сплетни' ? { selected: category } : {}" @back="backHome" />
    <ChanceCatalog v-if="chance" ref="chanceView" :items="items" :rates="rates" :sprite-for="spriteFor" @equipment="equipment = true; reset()" @back="backHome" @edit="emit('edit', $event)" />
    <section v-show="!standalone" class="collection page-body" :class="{ 'empty-shelf': emptyShelf }">
      <div class="heading page-head">
        <select v-if="!emptyShelf" v-model="group" aria-label="Категория" @change="browse(group)">
          <option>Главная</option><option>Сплетни</option><option>Уникальные</option><option>Базы под крафт</option><option>Лишние дырки</option><option>Таблички</option><option>Камни умений</option><option>Стратегии фарма</option><option>Секреты PoE</option><option>Стоимость билда</option><option>Крафт</option><option>Получить 100 лвл</option><option value="Экипировка">Сфера удачи</option><option>Кольцо Кулемака</option><option>Алмазные самоцветы</option><option>Алмаз суверена</option><option>Смазка амулетов</option><option value="Уровни карт">Что скрыто на картах</option><option>Метрики</option><option>Правила крафта</option>
          <option v-for="name in [...shortcuts.map(entry => entry.name), ...categories.map(([key]) => key)]" :key="name" :value="name">{{ name }}</option>
        </select>
        <h1>{{ category || group }}</h1><small aria-live="polite">{{ results.length }}</small>
        <div v-if="!emptyShelf" class="views">
          <button v-if="equipment && group === 'Экипировка'" @click="equipment = false">Сфера удачи</button>
          <select v-if="group !== 'Недавние'" v-model="order" aria-label="Сортировка по цене">
            <option value="desc">Сначала дорогие</option>
            <option value="asc">Сначала дешёвые</option>
          </select>
          <button aria-label="Сетка" :aria-pressed="!list" @click="list = false"><LayoutGrid :size="17" /></button>
          <button aria-label="Список" :aria-pressed="list" @click="list = true"><List :size="19" /></button>
        </div>
      </div>
      <label v-if="!emptyShelf" class="lookup">
        <Search :size="19" />
        <input ref="field" v-model="query" type="search" placeholder="Название, эффект или число…" aria-label="Поиск по каталогу" aria-keyshortcuts="/" @keydown="navigate">
        <kbd v-if="!query">/</kbd>
      </label>
      <div v-if="!emptyShelf" class="filters">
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
        <button v-for="item in shown" :key="item.name" :data-peek="item.name" :aria-pressed="current?.name === item.name" @click="choose(item)">
          <img draggable="false" v-if="spriteFor(item.name)" v-catalog-icon="spriteFor(item.name)" :data-src="spriteFor(item.name)" width="54" height="54" alt=""><Gem v-else :size="28" />
          <span><b>{{ item.name }}</b><small>{{ (english ? undefined : item.info?.ru) || item.label }}<template v-if="item.level"> · ур. {{ item.level }}</template></small>
            <em v-if="terms.length">{{ matchingLine([...item.lines, ...item.enLines], terms) }}</em>
          </span>
          <small v-if="item.price === undefined && item.info?.priceNote" class="tile-quote">{{ item.info.priceNote }}</small>
          <CatalogPrice v-else compact class="tile-quote" :divines="item.price" :rates="rates" />
          <Star v-if="favorites.includes(item.name)" class="star" :size="14" fill="currentColor" />
          <strong v-if="item.tier" :style="{ color: item.color }">{{ item.tier }}</strong>
        </button>
        <div v-if="shown.length < results.length" :ref="more" class="more" />
      </div>
      <div v-else-if="emptyShelf" class="empty history-empty">
        <component :is="group === 'Избранное' ? Star : Clock3" class="empty-icon" :size="36" aria-hidden="true" />
        <h2>{{ group === 'Избранное' ? 'Нет избранных предметов' : 'История просмотров пуста' }}</h2>
        <p>{{ group === 'Избранное' ? 'Отметь предмет звёздочкой, чтобы быстро найти его здесь.' : 'Открой любой предмет в каталоге, и он появится здесь.' }}</p>
        <button type="button" class="button primary" @click="backHome">Открыть каталог</button>
      </div>
      <div v-else class="empty">
        <h2>Нет подходящих предметов</h2>
        <button v-if="group === 'Избранное' || group === 'Недавние'" class="button" @click="reset">Сбросить фильтры</button>
        <button v-else class="button" @click="backHome">Все предметы</button>
      </div>
    </section>
    <aside v-if="!standalone && current" class="detail" :key="current.name">
      <button class="back" @click="inspecting = false"><ChevronLeft :size="18" /> Назад</button>
      <ItemDetail :item="current" :siblings="results" :hit="terms.length ? matchingLine(current.lines, terms) : ''" :favorite="favorites.includes(current.name)"
        :rates="rates" :market="market" :rules="rules" :library="library" :sprite-for="spriteFor"
        @choose="choose" @favorite="favorite(current.name)" @crumb="openCrumb(current, $event)" @edit="emit('edit', $event)" />
    </aside>
  </main>
</template>

<script setup lang="ts">
import type { Component } from 'vue';
import type { ExchangeRates } from '#market/economy.ts';
import type { Market } from '#market/snapshot.ts';
import type { Rule } from '#filter/core/studio.ts';
import type { TierItem } from '#market/price-tiers.ts';
import type { useRuleLibrary } from '#shared/studio/use-rule-library.ts';
import type { CatalogItem } from '#shared/catalog/catalog.ts';

import { ChevronLeft, Clock3, Gem, LayoutGrid, List, Search, Star, X } from 'lucide-vue-next';
import { defineAsyncComponent, computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { marketGroup } from '#filter/core/studio.ts';
import { useCatalogHistory } from './use-catalog-history.ts';
import { catalogGroups, tiers, catalogPrice, catalogItems, gemLevel, matchingLine } from '#shared/catalog/catalog.ts';
import { vCatalogIcon } from './catalog-icon.ts';
import { prefetchSections } from './prefetch-sections.ts';
import { UniqueCatalog } from './unique-catalog.ts';
import { paint, rgb } from '#shared/studio/studio-look.ts';
import { readStudioState, writeStudioState } from '#shared/studio/use-studio-state.ts';
import { useCatalogResults } from './use-catalog-results.ts';
import { useCatalogView } from './use-catalog-view.ts';
import { useShown } from '#shared/use-shown.ts';
import { readItem, router } from '#app/router.ts';
import { viewPath } from '#shared/catalog/catalog-route.ts';
import { useLinkedItem } from './use-linked-item.ts';
import { english } from '#i18n/locale.ts';

import CatalogPrice from '#shared/components/CatalogPrice.vue';
import CatalogShelf from './CatalogShelf.vue';
import HomePage from '#features/home/HomePage.vue';
import ItemDetail from './ItemDetail.vue';

const props = defineProps<{
  rates: ExchangeRates | undefined,
  market: Market | undefined,
  rules: Rule[],
  library: ReturnType<typeof useRuleLibrary>,
  spriteFor: (name: string) => string | undefined,
}>();
const emit = defineEmits<{ editor: [], edit: [item: TierItem] }>();
const MagicBases = defineAsyncComponent(() => import('#features/craft-bases/MagicBases.vue'));
const Jewels = defineAsyncComponent(() => import('#features/jewels/Jewels.vue'));
const ExtraSockets = defineAsyncComponent(() => import('#features/sockets/ExtraSockets.vue'));
const MetricsPage = defineAsyncComponent(() => import('#features/metrics/MetricsPage.vue'));
const AreaProgression = defineAsyncComponent(() => import('#features/map-tiers/AreaProgression.vue'));
const areaView = useTemplateRef<InstanceType<typeof AreaProgression>>('areaView');
const diamondIcon = import.meta.env.BASE_URL + 'unique-icons/2DItems_Jewels_Uniques_ConquerorsDemand.webp';
const AffinityJewel = defineAsyncComponent(() => import('#features/rings/AffinityJewel.vue'));
const ringIcon = import.meta.env.BASE_URL + 'unique-icons/2DItems_Rings_Uniques_TokenOfPassage05.webp';
const KulemakRing = defineAsyncComponent(() => import('#features/rings/KulemakRing.vue'));
const FarmGuides = defineAsyncComponent(() => import('#features/farm/FarmGuides.vue'));
const TabletMods = defineAsyncComponent(() => import('#features/tablets/TabletMods.vue'));
const SkillGems = defineAsyncComponent(() => import('#features/gems/SkillGems.vue'));
const CraftRules = defineAsyncComponent(() => import('#features/crafting/CraftRules.vue'));
const CraftEmulator = defineAsyncComponent(() => import('#features/crafting/CraftEmulator.vue'));
const LevelGuide = defineAsyncComponent(() => import('#features/level/LevelGuide.vue'));
const Anoints = defineAsyncComponent(() => import('#features/anoints/Anoints.vue'));
const ChanceCatalog = defineAsyncComponent(() => import('#features/chance/ChanceCatalog.vue'));
const chanceView = useTemplateRef<InstanceType<typeof ChanceCatalog>>('chanceView');
const selfContained: Record<string, Component> = { 'Сплетни': defineAsyncComponent(() => import('#features/secrets/NewsPage.vue')), 'Секреты PoE': defineAsyncComponent(() => import('#features/secrets/SecretsPage.vue')), 'Стоимость билда': defineAsyncComponent(() => import('#features/build-budget/BuildBudget.vue')), 'Путевые камни': defineAsyncComponent(() => import('#features/waystones/WaystoneRegex.vue')), 'Награды кампании': defineAsyncComponent(() => import('#features/campaign/CampaignRewards.vue')) };
const equipment = ref(false);
const uniques = useTemplateRef<InstanceType<typeof UniqueCatalog>>('uniques');
const field = useTemplateRef<HTMLInputElement>('field');
const tiles = useTemplateRef<HTMLElement>('tiles');
const query = ref('');
onMounted(() => void prefetchSections());
const magic = computed(() => group.value === 'Базы под крафт');
const sockets = computed(() => group.value === 'Лишние дырки');
const progression = computed(() => group.value === 'Уровни карт');
const kulemak = computed(() => group.value === 'Кольцо Кулемака');
const metrics = computed(() => group.value === 'Метрики');
const chance = computed(() => group.value === 'Экипировка' && !equipment.value);
// These sections bring their own page; every other one is the shared tile list with a detail card.
const ownPages = new Set(['Главная', 'Сплетни', 'Секреты PoE', 'Стоимость билда', 'Уникальные', 'Стратегии фарма', 'Таблички', 'Камни умений', 'Смазка амулетов', 'Получить 100 лвл', 'Крафт', 'Правила крафта', 'Алмазные самоцветы', 'Путевые камни', 'Награды кампании']);
const standalone = computed(() => ownPages.has(group.value) || chance.value || magic.value || sockets.value
  || progression.value || kulemak.value || group.value === 'Алмаз суверена' || metrics.value);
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
const knownNames = computed(() => new Set(items.value.map((item) => item.name)));
const { group, category, folded } = useCatalogView(groups);
const emptyShelf = computed(() => (group.value === 'Избранное' && favorites.value.length === 0) || (group.value === 'Недавние' && recent.value.length === 0));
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
const { effects, terms, results } = useCatalogResults({
  items,
  scoped,
  group,
  query,
  effect,
  status,
  tier,
  order,
  rules: () => props.rules,
  market: () => props.market,
  ruleStatus: (rule) => props.library.ruleStatus(rule),
});
const current = computed(() => results.value.find((item) => item.name === selected.value) ?? results.value[0]);
const { shown, more } = useShown(results, () => current.value, [query, group, category, effect, tier, status, order]);
watch([query, group, category, effect, tier, status, order], () => {
  tiles.value?.scrollTo(0, 0);
  inspecting.value = false;
  selected.value = '';
});

useLinkedItem(items, group, (name) => {
  [selected.value, inspecting.value] = [name, true];
});

// A second click on the open subcategory keeps it: only another button changes the view.
function openCategory(label: string): void {
  if (category.value === label)
    return;

  category.value = label;
  effect.value = '';
  query.value = '';
}

// The breadcrumb of the item card opens the list the item belongs to and keeps the card on it.
async function openCrumb(item: CatalogItem, label: string): Promise<void> {
  const card = inspecting.value;
  browse(item.group);
  reset();
  folded.value = '';
  equipment.value = item.group === 'Экипировка';
  category.value = (groups.value.get(item.group)?.labels.size ?? 0) > 1 ? label : '';
  // The view watcher clears the choice, so the item is chosen again after it.
  await nextTick();
  selected.value = item.name;
  inspecting.value = card;
}

// A second click on the open section folds its subcategories; another click opens them again.
function toggleGroup(name: string): void {
  if (group.value !== name)
    return browse(name);

  folded.value = folded.value === name ? '' : name;
}

// A second click on «Стратегии фарма» leads from an open strategy back to the top of the list.
function open(name: string): void {
  if (group.value !== name)
    return browse(name);

  if (name !== 'Стратегии фарма')
    return;

  category.value = '';
  document.querySelector('.farm-guides')?.scrollTo(0, 0);
}

function openMetric(name: string, label?: string): void {
  browse(name);
  reset();
  category.value = label ?? '';
}

function browse(name: string): void {
  equipment.value = false;
  group.value = name;
  category.value = '';
  effect.value = '';
  query.value = '';
  // The uniques view keeps its search over a reload; moving there through the menu starts clean.
  if (name === 'Уникальные') writeStudioState({ uniqueView: { ...readStudioState().uniqueView, query: '' } });
}

function backHome(): void {
  browse('Все предметы');
  reset();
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
  if (item) { browse(item.group);
    reset();
    query.value = item.name;
    choose(item);
  }
}

function choose(item: CatalogItem): void {
  // Выбран другой предмет: адрес больше не должен называть прежний.
  if (readItem())
    void router.replace(viewPath(group.value, category.value));

  selected.value = item.name;
  inspecting.value = true;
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

const sections = useTemplateRef<HTMLDialogElement>('sections');
const inDialog = ref(false);
async function showSections(): Promise<void> {
  inDialog.value = true;
  await nextTick();
  sections.value?.showModal();
}

function closeSections(): void {
  if (sections.value?.open) {
    inspecting.value = false;
    sections.value.close();
  }
}

watch(() => router.currentRoute.value.path, () => sections.value?.close());

defineExpose({ showSections, openItem, openCraft: () => open('Базы под крафт'), openRules: () => open('Уровни карт'), focus: () => {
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

<style scoped src="./catalog.css"></style>
