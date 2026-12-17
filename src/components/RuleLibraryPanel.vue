<template>
  <aside class="sidebar workspace-pane" tabindex="0" aria-label="Библиотека правил">
    <div class="section-head">
      <h2>Библиотека правил</h2>
      <button class="square" title="Добавить правило" aria-label="Добавить правило" @click="emit('addRule')">
        ＋
      </button>
    </div>
    <label class="search">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
      </svg>
      <input v-model="query" type="search" placeholder="Предмет, условие или #номер" aria-label="Поиск по предмету, условию или номеру правила" @input="categoryPanel = undefined" @keydown.enter.prevent="visibleRules[0] && pickRule(visibleRules[0])">
    </label>
    <p v-if="lookup.tier && /^\d+$/u.test(lookup.tier)" class="empty">
      Запрошен T{{ lookup.tier }}. Рыночные тиры обозначены буквами. Показаны все совпадения по названию.
    </p>
    <div class="library-browser" :class="{ 'is-browsing': categoryPanel && !query }">
      <nav class="library-filters" aria-label="Категории правил">
        <div class="library-nav-tabs" role="group" aria-label="Раздел библиотеки">
          <button type="button" :aria-pressed="libraryCategory === 'all' && !query && !categoryPanel" @click="chooseCategory('all')">
            <span lang="en">All rules</span>Все правила
          </button>
          <button v-if="marketPoolOptions.length" type="button" :aria-expanded="categoryPanel === 'pools'" aria-controls="library-mechanics" @click="categoryPanel = categoryPanel === 'pools' ? undefined : 'pools'">
            <span lang="en">Mechanics</span>Механики <span aria-hidden="true">{{ categoryPanel === 'pools' ? '▴' : '▾' }}</span>
          </button>
          <button v-if="staticGroups.length" type="button" :aria-expanded="categoryPanel === 'static'" aria-controls="library-static" @click="categoryPanel = categoryPanel === 'static' ? undefined : 'static'">
            <span lang="en">Static</span>Статические <span aria-hidden="true">{{ categoryPanel === 'static' ? '▴' : '▾' }}</span>
          </button>
        </div>
        <button class="library-all" type="button" :aria-pressed="libraryCategory === 'all' && !query" @click="chooseCategory('all')">
          <span>All rules · Все правила</span><small>{{ rules.length }}</small>
        </button>
        <div id="library-mechanics" :class="{ 'category-open': categoryPanel === 'pools' }" class="library-category-sections" aria-label="Рыночные механики">
          <section v-for="section in marketSections" :key="section.label" :aria-label="section.label">
            <h3>{{ english[section.label] }} · {{ section.label }}</h3>
            <div class="library-category-grid">
              <button v-for="pool in section.pools" :key="pool" type="button" :aria-pressed="libraryCategory === `pool:${pool}` && !query" @click="chooseCategory(`pool:${pool}`)">
                <span class="category-name">
                  <i v-if="paletteFor(pool)" class="pool-dot" :style="{ background: paint([...(paletteFor(pool)?.lights ?? []), 255]) }" aria-hidden="true"></i>
                  <span lang="en">{{ english[pool] ?? pool }}</span>
                  <span v-if="poolLabels[pool]" lang="ru">{{ poolLabels[pool] }}</span>
                </span><small>{{ poolCounts.get(pool) ?? 0 }}</small>
              </button>
            </div>
          </section>
        </div>
        <section id="library-static" :class="{ 'category-open': categoryPanel === 'static' }" class="library-category-sections" aria-label="Статические правила">
          <h3>Static · Статические правила</h3>
          <div class="library-category-grid">
            <button v-for="group in staticGroups" :key="group.name" type="button" :aria-pressed="libraryCategory === `static:${group.name}` && !query" @click="chooseCategory(`static:${group.name}`)">
              <span class="category-name">
                <span lang="en">{{ english[group.name] ?? group.name }}</span>
                <span lang="ru">{{ group.name === 'Currency & Crafting' ? 'Валюта и крафт' : group.name }}</span>
              </span><small>{{ group.count }}</small>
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
        <div class="status-tabs" role="group" aria-label="Действие правила">
          <button v-for="(label, key) in labels" :key="key" type="button" :aria-pressed="status === key" @click="status = key">
            {{ label }} <b>{{ totals[key] }}</b>
          </button>
        </div>
        <div ref="list" class="rules-list">
          <button v-for="rule in visibleRules" :key="rule.id" class="rule-row" :class="{ chosen: rule.id === selectedId }" :aria-pressed="rule.id === selectedId" :title="ruleName(rule)" @click="pickRule(rule)">
            <i :style="{ background: paint(rgb(rule, 'SetBorderColor')) }"></i>
            <span><strong>{{ ruleName(rule) }}</strong><small>{{ ruleSummary(rule) }}</small></span>
            <span class="rule-meta">
              <b>#{{ rules.indexOf(rule) + 1 }}</b>
              <span :class="ruleStatus(rule)">{{ labels[ruleStatus(rule)] }}</span>
            </span>
          </button>
          <p v-if="!visibleRules.length" class="empty">
            Ничего не найдено.
            <button class="text-button" type="button" @click="chooseCategory('all'); status = 'all'">Показать все правила</button>
          </p>
        </div>
      </section>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/studio';
import type { useRuleLibrary } from '../use-rule-library.ts';

import { useTemplateRef, watch } from 'vue';
import { paletteFor } from '#filter/pool-style';
import { poolLabels } from '#market/tiers';
import { paint, rgb } from '../studio-look.ts';

const english: Record<string, string> = {
  Валюта: 'Currency',
  Материалы: 'Materials',
  Камни: 'Gems',
  'Механики и награды': 'Mechanics & Rewards',
  Прочее: 'Other',
  Экипировка: 'Equipment',
  'Карты и ключи': 'Maps & Keys',
  Скрытие: 'Hidden',
  Currency: 'Exchange & Rarities',
  Crafting: 'Crafting & Modifiers',
  Quality: 'Quality',
  Sockets: 'Sockets & Jewels',
  Vaal: 'Vaal & Sacrifice',
  Shards: 'Currency Shards',
  Keys: 'Keys',
  Verisium: 'Verisium & Alloys',
  SoulCores: 'Soul Cores',
  SkillGems: 'Skill Gems',
  SupportGems: 'Support Gems',
  LineageSupportGems: 'Lineage Support Gems',
  SpiritGems: 'Spirit Gems',
  UncutGems: 'Uncut Gems',
  Ritual: 'Ritual & Omens',
  Breach: 'Breach & Catalysts',
};

const props = defineProps<{
  library: ReturnType<typeof useRuleLibrary>,
  hasEconomy: boolean,
  rules: Rule[],
}>();

const emit = defineEmits<{ prices: [], addRule: [] }>();

const {
  status,
  totals,
  ruleStatus,
  lookup,
  activeGroup,
  categoryPanel,
  libraryCategory,
  libraryResultsTitle,
  marketGroups,
  marketPool,
  marketPoolOptions,
  marketSections,
  poolCounts,
  query,
  selectedId,
  staticGroups,
  visibleRules,
  chooseCategory,
  pickRule,
  ruleName,
  ruleSummary,
  selectGroup,
} = props.library;
const labels = { all: 'Все', show: 'Показ', hide: 'Скрытие', off: 'Выкл.' };

const list = useTemplateRef<HTMLDivElement>('list');
watch([query, status, activeGroup], () => {
  if (list.value)
    list.value.scrollTop = 0;
}, { flush: 'post' });
watch([props.library.navigation, props.library.mobilePane], () => {
  list.value?.querySelector('.chosen')?.scrollIntoView({ block: 'nearest' });
}, { flush: 'post' });
</script>

<style scoped>
.library-nav-tabs [lang=en] { display: block; font-weight: 600; color: var(--text); }
.category-name { position: relative; display: grid; min-width: 0; gap: 2px; padding-block: 2px; line-height: 1.25; overflow-wrap: anywhere; }
.category-name:has(.pool-dot) { padding-inline-start: 14px; }
.category-name [lang=en] { color: var(--text); font-weight: 600; }
.category-name [lang=ru] { font-size: 11px; color: var(--muted); }
.pool-dot { position: absolute; top: 6px; left: 0; display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: 50%; }
.search:focus-within { border-color: var(--accent); }
.status-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 3px;
  margin-bottom: 8px;
  padding: 3px;
  background: var(--well);
  border-radius: 10px;
}
.status-tabs button {
  display: grid;
  gap: 1px;
  padding: 5px 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
}
.status-tabs b { font-size: 13px; font-variant-numeric: tabular-nums; }
.status-tabs button:hover { background: var(--panel-raised); }
.status-tabs button[aria-pressed=true] { background: var(--accent-wash); color: var(--accent); }
.rule-meta { display: grid; justify-items: end; gap: 3px; font-size: 10px; }
.rule-meta span { padding: 1px 5px; border-radius: 4px; background: var(--well); color: var(--muted); }
.rule-meta .show { color: var(--success); background: #19332f; }
.rule-meta .hide { color: var(--danger); background: #402530; }
</style>
