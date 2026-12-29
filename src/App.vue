<template>
  <StudioToolbar :files="files" :prices="prices" :data-update-blocked="updateBlocked || undefined">
    <button v-if="browsing" class="sections-button" type="button" aria-label="Разделы" aria-haspopup="dialog" :disabled="!catalog" @click="catalog?.showSections()">
      <LayoutGrid :size="19" /><span>Разделы</span>
    </button>
    <label v-if="!browsing" class="search">
      <Search :size="19" />
      <input
        ref="search"
        v-model="query"
        type="search"
        placeholder="Предмет или #номер"
        aria-label="Поиск по предмету, условию или номеру правила"
        aria-keyshortcuts="/"
        @input="library.categoryPanel.value = undefined; mobilePane = 'library'"
        @keydown="navigateSearch"
      >
      <kbd v-if="!query">/</kbd>
      <small v-else aria-live="polite">{{ resultPosition }}</small>
    </label>
    <ItemExtractor :library="library" :scene="scene" :rules="draft.rules" @shown="browsing = false" />
    <template v-if="!browsing" #back>
      <button type="button" class="leave-editor" @click="browsing = true">
        <ArrowLeft :size="18" />Вернуться
      </button>
    </template>
    <template v-if="browsing" #menu>
      <button type="button" @click="browsing = false">
        <SlidersHorizontal :size="17" />Редактор-конструктор
      </button>
    </template>
  </StudioToolbar>
  <p v-if="browsing && !catalogReady" class="catalog-loading">Загрузка каталога…</p>
  <ItemCatalog v-if="catalogReady" v-show="browsing" ref="catalog" :rates="economy?.rates" :market="market" :rules="draft.rules" :library="library" :sprite-for="scene.spriteFor" @edit="editItem" />
  <main v-if="!browsing" class="workspace" :data-pane="mobilePane">
    <nav class="workspace-nav segmented full" aria-label="Области редактора">
      <button
        type="button"
        :class="{ active: mobilePane === 'library' }"
        :aria-pressed="mobilePane === 'library'"
        @click="mobilePane = 'library'"
      >
        Правила
      </button>
      <button
        type="button"
        :class="{ active: mobilePane === 'editor' }"
        :aria-pressed="mobilePane === 'editor'"
        @click="mobilePane = 'editor'"
      >
        Сцена
      </button>
      <button type="button" :class="{ active: mobilePane === 'properties' }" :aria-pressed="mobilePane === 'properties'" :disabled="!selected" @click="mobilePane = 'properties'">
        Свойства
      </button>
    </nav>
    <RuleLibraryPanel v-model:unit="economyUnit" :library="library" :has-economy="economy !== undefined" :rules="draft.rules" @prices="economyDialog?.open()" @add-rule="actions.addRule" />
    <TierGallery v-if="library.tierItems.value && library.galleryOpen.value" :items="library.tierItems.value" :title="library.libraryResultsTitle.value" :market="market" :unit="economyUnit" :convert-price="prices.convertPrice" :sprite-for="scene.spriteFor" @choose="library.pickItem" />
    <ItemEditorPanel
      v-else
      v-model:tab="tab"
      :files="files"
      :library="library"
      :scene="scene"
      :prices="prices"
      :rules="draft.rules"
      @split-item="actions.splitItem"
      @open-matched-rule="openMatchedRule"
      @craft="openCraft"
    />
    <RuleInspector :scene="scene" v-model:inspector="inspector" :actions="actions" :library="library" :rule-count="draft.rules.length" />
  </main>

  <Teleport to="body">
    <MinimapDialog :scene="scene" />
    <MarketPricesDialog ref="economyDialog" :files="files" :prices="prices" :market-pool="marketPool" />
    <SyntaxReport
      ref="validationDialog"
      :syntax-issues="syntaxIssues"
      :syntax-errors="syntaxErrors"
      @select="showIssue"
    />
    <StudioNotices ref="notices" @report="validationDialog?.open()" />
  </Teleport>
  <ConfirmDialog ref="confirmDialog" />
  <ItemPeek />
</template>

<script setup lang="ts">
import type { TierItem } from './market/price-tiers.ts';
import type { FilterDocument } from '#filter/core/studio';

import { parseFilter, tags } from '#filter/core/studio';
import { ArrowLeft, LayoutGrid, Search, SlidersHorizontal } from 'lucide-vue-next';
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, useTemplateRef, watch } from 'vue';
import { useDropScene } from './composables/use-drop-scene.ts';
import { useRuleActions } from './composables/use-rule-actions.ts';
import { useRuleLibrary } from './composables/use-rule-library.ts';
import { readStudioState, writeStudioState } from './composables/use-studio-state.ts';
import { useStudioDocument } from './composables/use-studio-document.ts';
import { useStudioPrices } from './composables/use-studio-prices.ts';
import { findItemQuote } from '#market/economy';
import { router } from './router.ts';
import { itemContextKey } from './components/shared/item-context.ts';
import { uniqueChips } from './components/shared/unique-chips.ts';
import { describedItems, itemInfo } from './studio/catalog/studio-item-info.ts';

import ConfirmDialog from './components/layout/ConfirmDialog.vue';
import ItemPeek from './components/shared/ItemPeek.vue';
import ItemExtractor from './components/item/ItemExtractor.vue';
import ItemCatalog from './components/catalog/ItemCatalog.vue';
import ItemEditorPanel from './components/item/ItemEditorPanel.vue';
import MarketPricesDialog from './components/catalog/MarketPricesDialog.vue';
import MinimapDialog from './components/minimap/MinimapDialog.vue';
import RuleInspector from './components/rules/RuleInspector.vue';
import RuleLibraryPanel from './components/rules/RuleLibraryPanel.vue';
import StudioNotices from './components/layout/StudioNotices.vue';
import StudioToolbar from './components/layout/StudioToolbar.vue';
import fallback from './filter/data/originFilter.filter?raw';
import SyntaxReport from './components/rules/SyntaxReport.vue';
import TierGallery from './components/catalog/TierGallery.vue';

const savedState = readStudioState();
// A link to a section opens the catalog even if the editor was left open last time.
const browsing = ref(router.currentRoute.value.path === '/' ? savedState.browsing ?? true : true);
const catalog = useTemplateRef<InstanceType<typeof ItemCatalog>>('catalog');
const draft = ref<FilterDocument>(parseFilter(fallback));
const pages = import.meta.env.MODE === 'pages';
const tab = ref<'items' | 'code'>(savedState.tab ?? 'items');
const inspector = ref<'look' | 'effects' | 'conditions'>(savedState.inspector ?? 'look');
const confirmDialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('confirmDialog');
const economyDialog = useTemplateRef<InstanceType<typeof MarketPricesDialog>>('economyDialog');
const validationDialog = useTemplateRef<InstanceType<typeof SyntaxReport>>('validationDialog');
const notices = useTemplateRef<InstanceType<typeof StudioNotices>>('notices');

const library = useRuleLibrary(draft);
const { activeGroup, marketPool, mobilePane, pickRule, query, selected, selectedIndex, selectRule } = library;
activeGroup.value = savedState.group ?? activeGroup.value;
query.value = savedState.query ?? query.value;
const search = useTemplateRef<HTMLInputElement>('search');
const results = library.visibleRules;
const cursor = ref(-1);
const resultPosition = computed(() => cursor.value < 0
  ? String(results.value.length)
  : `${cursor.value + 1}/${results.value.length}`);

watch(results, () => {
  cursor.value = -1;
});

function hasModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
}

function focusSearch(event: KeyboardEvent): void {
  if (event.key !== '/' || hasModifier(event) || event.defaultPrevented)
    return;

  if (document.querySelector('dialog[open]') || document.activeElement?.closest('input, textarea, select, [contenteditable]'))
    return;

  event.preventDefault();
  if (browsing.value) {
    catalog.value?.focus();

    return;
  }

  search.value?.focus();
  search.value?.select();
}

onMounted(() => window.addEventListener('keydown', focusSearch));
onBeforeUnmount(() => window.removeEventListener('keydown', focusSearch));

function navigateSearch(event: KeyboardEvent): void {
  if (event.isComposing || hasModifier(event))
    return;

  if (event.key === 'Escape') {
    event.preventDefault();
    query.value = '';
    search.value?.blur();
    mobilePane.value = 'editor';

    return;
  }

  const rules = results.value;
  if (!query.value.trim() || !rules.length)
    return;

  if (event.key === 'Enter') {
    event.preventDefault();
    pickRule(rules[Math.max(0, cursor.value)]);
    search.value?.blur();

    return;
  }

  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    return;

  event.preventDefault();
  const step = event.key === 'ArrowDown' ? 1 : -1;
  const start = cursor.value < 0 && step < 0 ? 0 : cursor.value;
  cursor.value = (start + step + rules.length) % rules.length;
  pickRule(rules[cursor.value]);
  mobilePane.value = 'library';
}

const files = useStudioDocument({ draft, library, notify, confirmAction, pages });
const { economy, economyUnit, market, source, syntaxErrors, syntaxIssues } = files;
const catalogReady = ref(false);
const updateBlocked = computed(() => !browsing.value || !catalogReady.value || files.dirty.value || files.saving.value);
watch(files.loading, (loading) => {
  if (loading)
    return;

  catalogReady.value = true;
  // The published or local filter replaces the rules after startup, so the saved rule is restored here.
  const rule = savedState.rule === undefined ? undefined : draft.value.rules[savedState.rule];
  if (rule)
    selectRule(rule);
}, { once: true });

watch([browsing, tab, inspector, query, activeGroup, selectedIndex], () => {
  if (files.loading.value)
    return;

  writeStudioState({
    browsing: browsing.value,
    tab: tab.value,
    inspector: inspector.value,
    query: query.value,
    group: activeGroup.value,
    rule: selectedIndex.value < 0 ? undefined : selectedIndex.value,
  });
});
const prices = useStudioPrices(files);
const scene = useDropScene({ draft, library, market, source, convertPrice: prices.convertPrice, notify, pages });

// Item names in any text (guides, item cards, rules) become icon chips that open the catalog.
const itemNames = computed(() => new Set(['Grip of Kulemak', ...uniqueChips.keys(), ...describedItems(), ...draft.value.rules.flatMap((rule) => tags(rule, 'BaseType'))]));
function openCatalogItem(name: string): void {
  browsing.value = true;

  const unique = uniqueChips.get(name);
  if (unique) {
    void router.push(unique.path);

    return;
  }

  catalog.value?.openItem(name);
}
provide(itemContextKey, {
  get known() { return itemNames.value; },
  spriteFor: (name: string) => uniqueChips.get(name)?.icon ?? scene.spriteFor(name),
  open: openCatalogItem,
  // One price for an item everywhere: the market quote, or else the dated estimate of its description.
  priceOf: (name: string) => (market.value ? findItemQuote({ quotes: market.value.quotes, name, gemLevel: undefined })?.divines : undefined)
    ?? itemInfo(name)?.estimate?.divines,
  isUnique: (name: string) => uniqueChips.has(name),
  get rates() { return economy.value?.rates; },
});
const { sceneName, simulation, testName } = scene;
const actions = useRuleActions({ draft, library, notify, confirmAction });

watch(scene.testDrop, (active) => {
  if (active)
    browsing.value = false;
});

function editItem(item: TierItem): void {
  library.chooseCategory('all');
  query.value = item.name;
  library.pickItem(item);
  browsing.value = false;
}

function openCraft(): void {
  browsing.value = true;
  void nextTick(() => catalog.value?.openCraft());
}

function notify(kind: 'success' | 'error' | 'warning', text: string, report?: boolean, copy?: string): void {
  notices.value?.notify(kind, text, report, copy);
}

function confirmAction(text: string): Promise<boolean> {
  return confirmDialog.value?.ask(text) ?? Promise.resolve(false);
}

function openMatchedRule(): void {
  // Added rules are not in the editor list. The visitor's own ones are edited next to the map levels.
  if ((simulation.value?.rule.id ?? 0) < 0) {
    browsing.value = true;
    void nextTick(() => catalog.value?.openRules());

    return;
  }

  const rule = draft.value.rules.find((entry) => entry.id === simulation.value?.rule.id);
  if (rule === undefined)
    return;

  const name = sceneName.value;
  activeGroup.value = 'Все правила';
  query.value = '';
  selectRule(rule, name);
  testName.value = '';
}

function showIssue(block: number): void {
  const rule = draft.value.rules[block - 1];
  if (rule === undefined)
    return;

  activeGroup.value = 'Все правила';
  query.value = '';
  pickRule(rule);
  browsing.value = false;
  tab.value = 'code';
  inspector.value = 'conditions';
  validationDialog.value?.close();
}
</script>

<style>
.topbar .sections-button { display: none; }
.catalog-loading { grid-area: 2 / 1 / 3 / -1; place-self: center; color: var(--muted); }
@media (min-width: 1131px) {
  #app:has(.workspace) { --nav: clamp(320px, 22vw, 396px); }
}
#app:not(:has(.workspace)) {
  grid-template-columns: 228px minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
}
#app:not(:has(.workspace)) .topbar {
  grid-area: 1 / 2;
  padding: 12px 24px;
  min-height: 66px;
}
#app:not(:has(.workspace)) .market-rates { margin-inline: 0 auto; }
@media (min-width: 1361px) {
  #app:not(:has(.workspace)) .market-rates { gap: 22px; }
  #app:not(:has(.workspace)) .market-rates div:not(.snapshot) { display: flex; align-items: center; gap: 6px; }
  #app:not(:has(.workspace)) .market-rates .money { font-size: 14px; }
  #app:not(:has(.workspace)) .market-rates img { width: 21px; height: 21px; }
}
@media (max-width: 1130px) {
  #app .topbar { flex-wrap: wrap; }
  #app .market-rates { display: flex; flex-basis: 100%; justify-content: space-evenly; }
}
@media (min-width: 801px) {
  #app:not(:has(.workspace)) .market-rates > div:not(.snapshot) { display: flex; align-items: center; gap: 4px; }
}
@media (min-width: 1131px) and (max-width: 1360px) {
  #app:not(:has(.workspace)) .market-rates { gap: 14px; }
}
@media (min-width: 801px) and (max-width: 1130px) {
  #app:not(:has(.workspace)) .market-rates { justify-content: center; gap: 32px; }
}
/* The catalog header has no search field, so it still fits in one row here. The local mode has one more button and keeps two. */
@media (min-width: 1061px) and (max-width: 1130px) {
  #app:not(:has(.workspace)) .topbar:has(.button.primary.online-link) { flex-wrap: nowrap; gap: 12px; padding-inline: 16px; }
  #app:not(:has(.workspace)) .topbar:has(.button.primary.online-link) .market-rates { order: 0; flex-basis: auto; gap: 14px; padding-top: 0; margin-inline: 0 auto; }
}
/* Tighter gaps keep the header with the copy button in one row. */
@media (min-width: 1131px) and (max-width: 1500px) {
  #app:not(:has(.workspace)) .topbar { column-gap: 12px; }
}
.sidebar .section-head { padding-inline: 0; gap: 4px; }
@media (max-width: 1130px) {
  #app:has(.workspace) { --nav: 294px; }
  .sidebar .section-head h2 { display: none; }
}
@media (max-width: 1120px) {
  #app:not(:has(.workspace)) { grid-template-columns: 190px minmax(0, 1fr); }
}
@media (max-width: 800px) {
  #app:not(:has(.workspace)) { grid-template-columns: minmax(0, 1fr); }
  #app:not(:has(.workspace)) .topbar { grid-area: 1 / 1; padding: 8px 12px; }
  .topbar { flex-wrap: wrap; }
  .topbar .sections-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 44px;
    min-height: 44px;
    padding: 0 9px;
    color: var(--text);
    background: var(--panel-raised);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    font-size: 13px;
  }
}
@media (min-width: 350px) and (max-width: 374px) {
  .sections-button svg { display: none; }
}
@media (max-width: 349px) {
  .sections-button span { display: none; }
}
</style>
