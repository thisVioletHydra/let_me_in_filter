<template>
  <aside class="sidebar workspace-pane" tabindex="0" aria-label="Библиотека правил">
    <div class="section-head">
      <h2>Библиотека правил</h2>
      <button class="square" title="Добавить правило" aria-label="Добавить правило" @click="emit('addRule')">
        ＋
      </button>
    </div>
    <label class="search"><span aria-hidden="true">⌕</span><input v-model="query" type="search" placeholder="Найти предмет" aria-label="Поиск по предмету" @input="rulePage = 0; categoryPanel = undefined"></label>
    <div class="library-browser" :class="{ 'is-browsing': categoryPanel && !query }">
      <nav class="library-filters" aria-label="Категории правил">
        <div class="library-nav-tabs" role="group" aria-label="Раздел библиотеки">
          <button type="button" :aria-pressed="libraryCategory === 'all' && !query && !categoryPanel" @click="chooseCategory('all')">
            Все правила
          </button>
          <button v-if="marketPoolOptions.length" type="button" :aria-expanded="categoryPanel === 'pools'" aria-controls="library-mechanics" @click="categoryPanel = categoryPanel === 'pools' ? undefined : 'pools'">
            Механики <span aria-hidden="true">{{ categoryPanel === 'pools' ? '▴' : '▾' }}</span>
          </button>
          <button v-if="staticGroups.length" type="button" :aria-expanded="categoryPanel === 'static'" aria-controls="library-static" @click="categoryPanel = categoryPanel === 'static' ? undefined : 'static'">
            Статические <span aria-hidden="true">{{ categoryPanel === 'static' ? '▴' : '▾' }}</span>
          </button>
        </div>
        <button class="library-all" type="button" :aria-pressed="libraryCategory === 'all' && !query" @click="chooseCategory('all')">
          <span>Все правила</span><small>{{ rules.length }}</small>
        </button>
        <div id="library-mechanics" :class="{ 'category-open': categoryPanel === 'pools' }" class="library-category-sections" aria-label="Рыночные механики">
          <section v-for="section in marketSections" :key="section.label" :aria-label="section.label">
            <h3>{{ section.label }}</h3>
            <div class="library-category-grid">
              <button v-for="pool in section.pools" :key="pool" type="button" :aria-pressed="libraryCategory === `pool:${pool}` && !query" @click="chooseCategory(`pool:${pool}`)">
                <span>{{ poolLabels[pool] ?? pool }}</span><small>{{ poolCounts.get(pool) ?? 0 }}</small>
              </button>
            </div>
          </section>
        </div>
        <section id="library-static" :class="{ 'category-open': categoryPanel === 'static' }" class="library-category-sections" aria-label="Статические правила">
          <h3>Статические правила</h3>
          <div class="library-category-grid">
            <button v-for="group in staticGroups" :key="group.name" type="button" :aria-pressed="libraryCategory === `static:${group.name}` && !query" @click="chooseCategory(`static:${group.name}`)">
              <span>{{ group.name }}</span><small>{{ group.count }}</small>
            </button>
          </div>
        </section>
      </nav>
      <section class="library-results" aria-label="Правила выбранной категории">
        <div class="rules-head">
          <div>
            <p class="library-results-label">
              Список правил
            </p><h2>{{ libraryResultsTitle }}</h2>
          </div>
          <div class="library-result-actions">
            <span>{{ visibleRules.length }}</span>
            <button v-if="hasEconomy && libraryCategory.startsWith('pool:')" class="text-button" type="button" @click="emit('prices')">
              Цены
            </button>
          </div>
        </div>
        <div v-if="libraryCategory.startsWith('pool:')" class="library-tier-panel">
          <div class="library-tiers" role="group" aria-label="Тиры выбранной механики">
            <button type="button" :aria-pressed="activeGroup === `pool:${marketPool}` && !query" @click="selectGroup(`pool:${marketPool}`)">
              Все
            </button>
            <button v-for="group in marketGroups" :key="group.name" type="button" :title="`${group.count} правил`" :aria-pressed="activeGroup === group.name && !query" @click="selectGroup(group.name)">
              {{ group.name.split(' · ')[1] }}
            </button>
          </div>
        </div>
        <div class="rules-list">
          <button v-for="rule in pagedRules" :key="rule.id" class="rule-row" :class="{ chosen: rule.id === selectedId }" :aria-pressed="rule.id === selectedId" :title="ruleName(rule)" @click="pickRule(rule)">
            <i :style="{ background: paint(rgb(rule, 'SetBorderColor')) }"></i>
            <span><strong>{{ ruleName(rule) }}</strong><small>{{ ruleSummary(rule) }}</small></span>
            <b>{{ rules.indexOf(rule) + 1 }}</b>
          </button>
          <p v-if="!visibleRules.length" class="empty">
            Ничего не найдено.
          </p>
        </div>
        <nav v-if="rulePageCount > 1" class="rule-pagination" aria-label="Страницы правил">
          <button type="button" :disabled="currentRulePage === 0" aria-label="Предыдущая страница" @click="rulePage = currentRulePage - 1">
            ‹
          </button>
          <span aria-live="polite">{{ currentRulePage + 1 }} / {{ rulePageCount }}</span>
          <button type="button" :disabled="currentRulePage + 1 >= rulePageCount" aria-label="Следующая страница" @click="rulePage = currentRulePage + 1">
            ›
          </button>
        </nav>
      </section>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/studio';
import type { useRuleLibrary } from '../use-rule-library.ts';

import { poolLabels } from '#market/tiers';
import { paint, rgb } from '../studio-look.ts';

const props = defineProps<{
  library: ReturnType<typeof useRuleLibrary>,
  hasEconomy: boolean,
  rules: Rule[],
}>();

const emit = defineEmits<{ prices: [], addRule: [] }>();

const {
  activeGroup,
  categoryPanel,
  currentRulePage,
  libraryCategory,
  libraryResultsTitle,
  marketGroups,
  marketPool,
  marketPoolOptions,
  marketSections,
  pagedRules,
  poolCounts,
  query,
  rulePage,
  rulePageCount,
  selectedId,
  staticGroups,
  visibleRules,
  chooseCategory,
  pickRule,
  ruleName,
  ruleSummary,
  selectGroup,
} = props.library;
</script>
