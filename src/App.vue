<template>
  <nav class="rail" aria-label="Инструменты">
    <button title="Категории" aria-label="Категории" :aria-pressed="!!library.categoryPanel.value" @click="browse(true)"><LayoutGrid /></button>
    <button title="Список правил" aria-label="Список правил" :aria-pressed="!library.categoryPanel.value" @click="browse(false)"><ListFilter /></button>
    <button title="Сцена дропа" aria-label="Сцена дропа" @click="focusPane('editor')"><Layers /></button>
    <button title="Свойства правила" aria-label="Свойства правила" :disabled="!selected" @click="focusPane('properties')"><Settings /></button>
    <button title="Цены тиров" aria-label="Цены тиров" :disabled="!economy" @click="economyDialog?.open()"><ChartColumn /></button>
    <button class="rail-end" title="Проверить синтаксис" aria-label="Проверить синтаксис" @click="validationDialog?.open()"><ShieldCheck /></button>
  </nav>
  <StudioToolbar :files="files" :prices="prices" @validate="validationDialog?.open()">
    <label class="search">
      <Search :size="19" />
      <input v-model="query" type="search" placeholder="Предмет или #номер" aria-label="Поиск по предмету, условию или номеру правила" @input="browse(false)" @keydown.enter.prevent="library.visibleRules.value[0] && pickRule(library.visibleRules.value[0])">
    </label>
    <ItemExtractor :library="library" :scene="scene" :rules="draft.rules" />
  </StudioToolbar>
  <main class="workspace" :data-pane="mobilePane">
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
    <RuleLibraryPanel :library="library" :has-economy="economy !== undefined" :rules="draft.rules" @prices="economyDialog?.open()" @add-rule="actions.addRule" />
    <ItemEditorPanel
      v-model:tab="tab"
      :files="files"
      :library="library"
      :scene="scene"
      :prices="prices"
      @split-item="actions.splitItem"
      @open-matched-rule="openMatchedRule"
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
</template>

<script setup lang="ts">
import type { FilterDocument } from '#filter/studio';

import { parseFilter } from '#filter/studio';
import { ChartColumn, Layers, LayoutGrid, ListFilter, Search, Settings, ShieldCheck } from 'lucide-vue-next';
import { nextTick, ref, useTemplateRef } from 'vue';
import { useDropScene } from './use-drop-scene.ts';
import { useRuleActions } from './use-rule-actions.ts';
import { useRuleLibrary } from './use-rule-library.ts';
import { useStudioDocument } from './use-studio-document.ts';
import { useStudioPrices } from './use-studio-prices.ts';

import ConfirmDialog from './components/ConfirmDialog.vue';
import ItemExtractor from './components/ItemExtractor.vue';
import ItemEditorPanel from './components/ItemEditorPanel.vue';
import MarketPricesDialog from './components/MarketPricesDialog.vue';
import MinimapDialog from './components/MinimapDialog.vue';
import RuleInspector from './components/RuleInspector.vue';
import RuleLibraryPanel from './components/RuleLibraryPanel.vue';
import StudioNotices from './components/StudioNotices.vue';
import StudioToolbar from './components/StudioToolbar.vue';
import fallback from './filter/originFilter.filter?raw';
import SyntaxReport from './SyntaxReport.vue';

const draft = ref<FilterDocument>(parseFilter(fallback));
const pages = import.meta.env.MODE === 'pages';
const tab = ref<'items' | 'code'>('items');
const inspector = ref<'look' | 'effects' | 'conditions'>('look');
const confirmDialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('confirmDialog');
const economyDialog = useTemplateRef<InstanceType<typeof MarketPricesDialog>>('economyDialog');
const validationDialog = useTemplateRef<InstanceType<typeof SyntaxReport>>('validationDialog');
const notices = useTemplateRef<InstanceType<typeof StudioNotices>>('notices');

const library = useRuleLibrary(draft);
const { activeGroup, marketPool, mobilePane, pickRule, query, selected, selectRule } = library;
const files = useStudioDocument({ draft, library, notify, confirmAction, pages });
const { economy, market, source, syntaxErrors, syntaxIssues } = files;
const prices = useStudioPrices(files);
const scene = useDropScene({ draft, library, market, source, convertPrice: prices.convertPrice, notify, pages });
const { sceneName, simulation, testName } = scene;
const actions = useRuleActions({ draft, library, notify, confirmAction });

function browse(categories: boolean) {
  library.categoryPanel.value = categories ? 'pools' : undefined;
  mobilePane.value = 'library';
}

function focusPane(pane: 'editor' | 'properties') {
  mobilePane.value = pane;
  void nextTick(() => {
    const target = document.querySelector<HTMLElement>('.' + pane);
    target?.focus({ preventScroll: true });
    target?.scrollTo({ top: 0 });
  });
}

function notify(kind: 'success' | 'error' | 'warning', text: string, report?: boolean): void {
  notices.value?.notify(kind, text, report);
}

function confirmAction(text: string): Promise<boolean> {
  return confirmDialog.value?.ask(text) ?? Promise.resolve(false);
}

function openMatchedRule(): void {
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
  tab.value = 'code';
  inspector.value = 'conditions';
  validationDialog.value?.close();
}
</script>
