<template>
  <aside class="sidebar workspace-pane" tabindex="0" aria-label="Библиотека правил">
    <div class="section-head">
      <h2 aria-label="Loot Studio"><Gem :size="23" /></h2>
      <LibraryQuickActions v-model:unit="unit" :has-economy="hasEconomy" :hidden-count="hiddenCount" :divine="divineRule !== undefined" @prices="emit('prices')" @hidden="chooseCategory('static:Скрытие')" @divine="divineRule && pickItem({ rule: divineRule, name: 'Divine Orb' })" />
      <button class="square" title="Добавить правило" aria-label="Добавить правило" @click="emit('addRule')"><Plus :size="19" /></button>
    </div>
    <div class="library-mode">
      <button :aria-pressed="!categoryPanel" @click="categoryPanel = undefined"><ListFilter :size="16" />Правила</button>
      <button :aria-pressed="!!categoryPanel" @click="categoryPanel = 'pools'"><LayoutGrid :size="16" />Категории</button>
    </div>
    <p v-if="lookup.tier && /^\d+$/u.test(lookup.tier)" class="empty">
      Запрошен T{{ lookup.tier }}. Рыночные тиры обозначены буквами. Показаны все совпадения по названию.
    </p>
    <div class="library-browser" :class="{ 'is-browsing': categoryPanel }">
      <nav class="library-filters" aria-label="Категории правил">
        <section class="price-tiers library-category-sections category-open" aria-label="Дорогие тиры по всем механикам">
          <h3>By price · Дорогие тиры</h3>
          <div class="library-category-grid">
            <button v-for="tier in priceTiers" :key="tier" type="button" :aria-pressed="libraryCategory === `tier:${tier}` && !query" @click="chooseCategory(`tier:${tier}`)">
              <span class="category-name">
                <i class="pool-dot" :style="{ background: tierColors[tier] }" aria-hidden="true"></i>
                <span lang="en">Tier {{ tier }}</span>
                <span lang="ru">все механики</span>
              </span><small>{{ tierItemCounts.get(tier) ?? 0 }}</small>
            </button>
          </div>
        </section>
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
            <span>{{ tierItems?.length ?? visibleRules.length }}</span>
            <button v-if="tierItems && !galleryOpen" class="text-button" type="button" @click="galleryOpen = true">
              Весь пул
            </button>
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
        <div v-if="tierItems" ref="list" class="rules-list">
          <button v-for="item in tierItems" :key="`${item.rule.id}:${item.name}`" class="rule-row" :class="{ chosen: item.rule.id === selectedId && item.name === itemName }" :aria-pressed="item.rule.id === selectedId && item.name === itemName" :title="item.name" @click="pickItem(item)">
            <Gem :size="17" :style="{ color: paint(rgb(item.rule, 'SetBorderColor')) }" />
            <span><strong>{{ item.name }}</strong><small>{{ ruleSummary(item.rule) }}</small></span>
            <span class="rule-meta">
              <b>#{{ rules.indexOf(item.rule) + 1 }}</b>
              <span :class="ruleStatus(item.rule)">{{ labels[ruleStatus(item.rule)] }}</span>
            </span>
          </button>
          <p v-if="!tierItems.length" class="empty">
            В этом тире сейчас нет предметов.
          </p>
        </div>
        <div v-else ref="list" class="rules-list">
          <button v-for="rule in visibleRules" :key="rule.id" class="rule-row" :class="{ chosen: rule.id === selectedId }" :aria-pressed="rule.id === selectedId" :title="ruleName(rule)" @click="pickRule(rule)">
            <Gem :size="17" :style="{ color: paint(rgb(rule, 'SetBorderColor')) }" />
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
import type { Rule } from '#filter/core/studio';
import type { Unit } from '#market/economy';
import type { useRuleLibrary } from '../../composables/use-rule-library.ts';

import { Gem, LayoutGrid, ListFilter, Plus } from 'lucide-vue-next';
import { computed, useTemplateRef, watch } from 'vue';
import { marketGroup, tags } from '#filter/core/studio';
import { paletteFor } from '#filter/render/pool-style';
import { poolLabels } from '#market/tiers';
import { paint, rgb } from '../../studio/studio-look.ts';
import { priceTiers } from '../../market/price-tiers.ts';

import LibraryQuickActions from '../layout/LibraryQuickActions.vue';

const tierColors = { SSS: 'rgb(255 0 255)', SS: 'rgb(0 92 255)', S: 'rgb(255 44 0)' };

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
const unit = defineModel<Unit>('unit', { required: true });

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
  marketSections,
  poolCounts,
  galleryOpen,
  tierItemCounts,
  tierItems,
  itemName,
  query,
  selectedId,
  staticGroups,
  visibleRules,
  chooseCategory,
  pickItem,
  pickRule,
  ruleName,
  ruleSummary,
  selectGroup,
} = props.library;

const hiddenCount = computed(() => staticGroups.value.find(({ name }) => name === 'Скрытие')?.count ?? 0);
// The market rule for Divine Orb, the anchor of tier S, not a leveling rule that hides it later.
const divineRule = computed(() => props.rules.find((rule) => marketGroup(rule) !== undefined && tags(rule, 'BaseType').includes('Divine Orb')));
const labels = { all: 'Все', show: 'Показ', hide: 'Скрытие', off: 'Выкл.' };

const list = useTemplateRef<HTMLDivElement>('list');
watch([query, status, activeGroup], () => {
  if (list.value)
    list.value.scrollTop = 0;
}, { flush: 'post' });
watch([props.library.navigation, props.library.mobilePane, categoryPanel], () => {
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
