<template>
  <StudioToolbar :files="files" :prices="prices" @validate="validationDialog?.open()">
    <label class="search">
      <Search :size="19" />
      <input v-model="query" type="search" placeholder="Предмет или #номер" aria-label="Поиск по предмету, условию или номеру правила" @input="library.categoryPanel.value = undefined; mobilePane = 'library'" @keydown.enter.prevent="library.visibleRules.value[0] && pickRule(library.visibleRules.value[0])">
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
import type { FilterDocument } from '#filter/core/studio';

import { parseFilter } from '#filter/core/studio';
import { Search } from 'lucide-vue-next';
import { ref, useTemplateRef } from 'vue';
import { useDropScene } from './composables/use-drop-scene.ts';
import { useRuleActions } from './composables/use-rule-actions.ts';
import { useRuleLibrary } from './composables/use-rule-library.ts';
import { useStudioDocument } from './composables/use-studio-document.ts';
import { useStudioPrices } from './composables/use-studio-prices.ts';

import ConfirmDialog from './components/ConfirmDialog.vue';
import ItemExtractor from './components/ItemExtractor.vue';
import ItemEditorPanel from './components/ItemEditorPanel.vue';
import MarketPricesDialog from './components/MarketPricesDialog.vue';
import MinimapDialog from './components/MinimapDialog.vue';
import RuleInspector from './components/RuleInspector.vue';
import RuleLibraryPanel from './components/RuleLibraryPanel.vue';
import StudioNotices from './components/StudioNotices.vue';
import StudioToolbar from './components/StudioToolbar.vue';
import fallback from './filter/data/originFilter.filter?raw';
import SyntaxReport from './components/SyntaxReport.vue';
import TierGallery from './components/TierGallery.vue';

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
const { economy, economyUnit, market, source, syntaxErrors, syntaxIssues } = files;
const prices = useStudioPrices(files);
const scene = useDropScene({ draft, library, market, source, convertPrice: prices.convertPrice, notify, pages });
const { sceneName, simulation, testName } = scene;
const actions = useRuleActions({ draft, library, notify, confirmAction });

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
