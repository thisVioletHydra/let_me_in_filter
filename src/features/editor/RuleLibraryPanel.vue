<template>
  <aside class="sidebar workspace-pane rule-library" tabindex="0" aria-label="Библиотека правил">
    <header class="library-intro">
      <div class="library-heading">
        <span class="step-number" aria-hidden="true">01</span>
        <h2>Выбери предмет или правило</h2>
      </div>
    </header>
    <div class="library-search-box">
      <slot name="search" />
      <button class="add-rule" type="button" aria-label="Добавить правило" title="Добавить правило" @click="emit('addRule')"><Plus :size="18" aria-hidden="true" /><span>Добавить</span></button>
    </div>
    <div class="library-mode" role="group" aria-label="Способ выбора">
      <button type="button" :aria-pressed="!categoryPanel" @click="categoryPanel = undefined"><ListFilter :size="16" aria-hidden="true" /><span>Правила</span><small>{{ rules.length }}</small></button>
      <button type="button" :aria-pressed="!!categoryPanel" @click="categoryPanel = 'pools'"><LayoutGrid :size="16" aria-hidden="true" /><span>Категории</span></button>
      <details class="library-extra">
        <summary title="Дополнительные действия" aria-label="Дополнительные действия"><Ellipsis :size="19" aria-hidden="true" /></summary>
        <div class="library-extra-content">
          <LibraryQuickActions v-model:unit="unit" :has-economy="hasEconomy" :hidden-count="hiddenCount" :divine="divineRule !== undefined" @prices="emit('prices')"
            @hidden="chooseCategory('static:Скрытие')" @divine="categoryPanel = undefined; divineRule && pickItem({ rule: divineRule, name: 'Divine Orb' })" />
          <p>Например: Divine Orb, #12 или Tier S.</p>
        </div>
      </details>
    </div>
    <p v-if="lookup.tier && /^\d+$/u.test(lookup.tier)" class="empty">
      Запрошен T{{ lookup.tier }}. Рыночные тиры обозначены буквами. Показаны все совпадения по названию.
    </p>
    <div class="library-browser" :class="{ 'is-browsing': categoryPanel }">
      <nav class="library-filters" aria-label="Категории правил">
        <p class="category-hint">Тиры — предметы. Остальные категории — правила.</p>
        <section class="price-tiers library-category-sections category-open" aria-label="Дорогие тиры по всем механикам">
          <h3>По стоимости предметов</h3>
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
          <span>Все правила</span><small>{{ rules.length }}</small>
        </button>
        <div id="library-mechanics" class="library-category-sections category-open" aria-label="Рыночные механики">
          <h3 class="section-title">Механики и категории рынка</h3>
          <section v-for="section in marketSections" :key="section.label" :aria-label="section.label">
            <h3>{{ section.label }}</h3>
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
        <section id="library-static" class="library-category-sections category-open" aria-label="Статические правила">
          <h3>Условия и статические правила</h3>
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
            <h2>{{ libraryResultsTitle }}</h2>
          </div>
          <div class="library-result-actions">
            <span class="result-count" aria-live="polite">{{ tierItems?.length ?? visibleRules.length }}</span>
            <button v-if="tierItems && !galleryOpen" class="text-button" type="button" @click="galleryOpen = true">
              Все предметы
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
        <div v-if="selectedIndex >= 0" class="current-selection">
          <Check :size="14" aria-hidden="true" />
          <div class="selection-name"><small>Выбрано</small><b>#{{ selectedIndex + 1 }}</b><strong>{{ itemName }}</strong></div>
          <button type="button" class="remove-rule" aria-label="Удалить выбранное правило" title="Удалить выбранное правило" @click="emit('removeRule')"><Trash2 :size="16" aria-hidden="true" /><span>Удалить</span></button>
        </div>
        <div class="status-tabs" role="group" aria-label="Действие правила">
          <button v-for="(label, key) in labels" :key="key" type="button" :aria-pressed="status === key" @click="status = key">
            {{ label }} <b>{{ totals[key] }}</b>
          </button>
        </div>
        <div v-if="tierItems" ref="list" class="rules-list">
          <button v-for="item in tierItems" :key="`${item.rule.id}:${item.name}`" class="rule-row" :class="{ chosen: item.rule.id === selectedId && item.name === itemName }" :aria-pressed="item.rule.id === selectedId && item.name === itemName" :title="item.name" @click="pickItem(item)">
            <Gem :size="17" :style="{ color: paint(rgb(item.rule, 'SetBorderColor')) }" />
            <span :data-peek="item.name"><strong>{{ item.name }}</strong><small>{{ ruleSummary(item.rule) }}</small></span>
            <span class="rule-meta">
              <b>#{{ rules.indexOf(item.rule) + 1 }}</b><Check v-if="item.rule.id === selectedId && item.name === itemName" :size="14" aria-hidden="true" class="selected-mark" />
              <span :class="ruleStatus(item.rule)">{{ labels[ruleStatus(item.rule)] }}</span>
            </span>
          </button>
          <div v-if="!tierItems.length" class="library-empty">
            <SearchX :size="22" aria-hidden="true" />
            <strong>В этом тире сейчас нет предметов.</strong>
            <button type="button" class="text-button" @click="status = 'all'">Показать все статусы</button>
          </div>
        </div>
        <div v-else ref="list" class="rules-list">
          <button v-for="rule in visibleRules" :key="rule.id" class="rule-row" :class="{ chosen: rule.id === selectedId }" :aria-pressed="rule.id === selectedId" :title="ruleName(rule)" @click="pickRule(rule)">
            <Gem :size="17" :style="{ color: paint(rgb(rule, 'SetBorderColor')) }" />
            <span><strong>{{ ruleName(rule) }}</strong><small>{{ ruleSummary(rule) }}<template v-if="tags(rule, 'BaseType').length > 1"> · {{ tags(rule, 'BaseType').length }}</template></small>
              <small v-if="customRule(rule)" class="custom-tag"><span>Своё правило</span><template v-if="customRuleTitle(rule)"> · {{ customRuleTitle(rule) }}</template></small></span>
            <span class="rule-meta">
              <b>#{{ rules.indexOf(rule) + 1 }}</b><Check v-if="rule.id === selectedId" :size="14" aria-hidden="true" class="selected-mark" />
              <span :class="ruleStatus(rule)">{{ labels[ruleStatus(rule)] }}</span>
            </span>
          </button>
          <div v-if="!visibleRules.length" class="library-empty">
            <SearchX :size="22" aria-hidden="true" />
            <strong>Ничего не найдено</strong>
            <p>Попробуй другое название, номер правила или убери фильтры.</p>
            <button class="text-button" type="button" @click="chooseCategory('all'); status = 'all'">Показать все правила</button>
          </div>
        </div>
      </section>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio.ts';
import type { Unit } from '#market/economy.ts';
import type { useRuleLibrary } from '#shared/studio/use-rule-library.ts';

import { Check, Ellipsis, Gem, LayoutGrid, ListFilter, Plus, SearchX, Trash2 } from 'lucide-vue-next';
import { registerPhrases } from '#i18n/translate-dom.ts';
import { customRule, customRuleTitle } from './new-rule.ts';
import { computed, useTemplateRef, watch } from 'vue';
import { marketGroup, tags } from '#filter/core/studio.ts';
import { paletteFor } from '#filter/render/pool-style.ts';
import { poolLabels } from '#market/tiers.ts';
import { paint, rgb } from '#shared/studio/studio-look.ts';
import { priceTiers } from '#market/price-tiers.ts';

import LibraryQuickActions from './LibraryQuickActions.vue';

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

registerPhrases({
  'Библиотека': 'Library',
  'Дополнительные действия': 'More actions',
  'Добавить': 'Add',
  'Удалить выбранное правило': 'Delete selected rule',
  'Своё правило': 'Custom rule',
  'Выбери предмет или правило': 'Choose an item or rule',
  'Найди предмет по имени или открой правило по номеру. Затем проверь его на сцене.': 'Find an item by name or a rule by number. Then preview it in the scene.',
  'Например: Divine Orb, #12 или Tier S.': 'Example: Divine Orb, #12 or Tier S.',
  'Способ выбора': 'Selection mode',
  'Тиры — предметы. Остальные категории — правила.': 'Tiers count items; other categories count rules.',
  'Скрытые': 'Hidden',
  'По стоимости предметов': 'By item value',
  'Механики и категории рынка': 'Mechanics and market categories',
  'Условия и статические правила': 'Conditions and static rules',
  'Предметы по стоимости': 'Items by value',
  'Правила фильтра': 'Filter rules',
  'Все предметы': 'All items',
  'Выбери предмет, чтобы открыть его правило.': 'Choose an item to open its rule.',
  'Одно правило может управлять несколькими предметами.': 'One rule can control several items.',
  'Предметов в правиле': 'Items in this rule',
  'Выбрано': 'Selected',
  'Выключено': 'Disabled',
  'Показать все статусы': 'Show all statuses',
  'Попробуй другое название, номер правила или убери фильтры.': 'Try another name, rule number, or clear filters.',
});

const props = defineProps<{
  library: ReturnType<typeof useRuleLibrary>,
  hasEconomy: boolean,
  rules: Rule[],
}>();

const emit = defineEmits<{ prices: [], addRule: [], removeRule: [] }>();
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
  selectedIndex,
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
const labels = { all: 'Все', show: 'Показ', hide: 'Скрытие', off: 'Выключено' };

const list = useTemplateRef<HTMLDivElement>('list');
watch([query, status, activeGroup], () => {
  if (list.value)
    list.value.scrollTop = 0;
}, { flush: 'post' });
watch([props.library.navigation, props.library.mobilePane, categoryPanel], () => {
  const panel = list.value;
  const chosen = panel?.querySelector<HTMLElement>('.chosen');

  if (!panel || !chosen) return;

  const bounds = panel.getBoundingClientRect();
  const row = chosen.getBoundingClientRect();

  if (row.top < bounds.top) panel.scrollTop += row.top - bounds.top;

  if (row.bottom > bounds.bottom) panel.scrollTop += row.bottom - bounds.bottom;
}, { flush: 'post' });
</script>

<style scoped>
.rule-library { gap: 6px; padding: 10px 10px 12px; overflow: hidden; }
.library-intro, .library-search-box, .library-tools { display: grid; gap: 8px; min-width: 0; }
.library-heading { display: flex; align-items: center; gap: 8px; }
.step-number { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 10px; color: var(--accent); background: var(--accent-wash); font: 700 13px/1 ui-monospace, monospace; }
.library-eyebrow { margin: 0 0 3px; color: var(--muted); font-size: 11px; font-weight: 650; }
.library-heading h2 { margin: 0; color: var(--text); font-size: 14px; font-weight: 680; line-height: 1.3; }
.intro-text, .library-search-box p, .result-hint, .category-hint { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.4; }
.library-search-box { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 6px; }
.library-search-box :slotted(.workspace-search) { width: 100%; min-width: 0; }
.library-search-box :slotted(.workspace-search input) { min-width: 0; width: 100%; }
.add-rule { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 44px; padding: 0 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--accent-wash); color: var(--text); font-family: inherit; font-size: 13px; font-weight: 650; line-height: 1.2; }
.add-rule:hover, .add-rule:focus-visible { border-color: var(--accent); color: var(--accent); }
.rule-library .library-mode { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr) auto; padding: 3px; gap: 3px; border: 1px solid var(--line); border-radius: 12px; background: var(--well); }
.rule-library .library-mode button { display: inline-flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; min-height: 44px; border-radius: 9px; padding: 6px 4px; font-size: 13px; color: var(--muted); }
.rule-library .library-mode button[aria-pressed=true] { background: var(--accent-wash); color: var(--accent); }
.library-extra { position: relative; min-width: 44px; }
.library-extra summary { display: grid; place-items: center; min-width: 44px; min-height: 44px; border-radius: 9px; cursor: pointer; color: var(--muted); list-style: none; }
.library-extra summary::-webkit-details-marker { display: none; }
.library-extra[open] { z-index: 10; }
.library-extra[open] summary { background: var(--panel-raised); color: var(--accent); }
.library-extra-content { position: absolute; top: calc(100% + 4px); right: 0; width: min(250px,75vw); padding: 8px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel); box-shadow: 0 8px 20px #0008; }
.library-extra-content p { margin-top: 8px; color: var(--muted); font-size: 11px; line-height: 1.35; }
.library-mode small { font: 10px ui-monospace, monospace; opacity: .8; }
.rule-library .library-browser { display: flex; flex-direction: column; flex: 1 1 0; min-height: 0; overflow: hidden; padding: 0; gap: 0; }
.rule-library .library-browser .library-filters { display: none; }
.rule-library .library-browser.is-browsing .library-filters { display: grid; }
.rule-library .library-browser.is-browsing .library-results { display: none; }
.rule-library .library-browser .library-results { display: flex; overflow: hidden; }
.rule-library .library-browser :is(.library-filters, .library-results) { width: 100%; flex: 1; padding: 0; border: 0; min-width: 0; min-height: 0; }
.rule-library .library-filters { gap: 12px; }
.rule-library .library-browser :is(.library-category-sections, .library-all) { display: grid; }
.rule-library .library-filters h3 { margin: 0; padding: 8px 0 5px; border: 0; color: var(--muted); font-size: 12px; line-height: 1.3; }
.rule-library .library-filters .section-title { color: var(--text); font-weight: 700; }
.rule-library .library-category-sections { gap: 8px; padding: 0 2px; }
.rule-library .library-category-grid { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.rule-library .library-filters button { min-height: 44px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-raised); color: var(--text); font-size: 12px; }
.rule-library .library-filters button[aria-pressed=true] { border-color: var(--accent); background: var(--accent-wash); color: var(--accent); }
.rule-library .library-filters button:hover { border-color: var(--accent); }
.rule-library .price-tiers .library-category-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.rule-library .price-tiers .library-category-grid button { display: grid; grid-template-columns: minmax(0,1fr); gap: 3px; }
.category-name { position: relative; display: grid; min-width: 0; gap: 2px; padding-block: 2px; line-height: 1.25; overflow-wrap: anywhere; }
.category-name:has(.pool-dot) { padding-inline-start: 14px; }
.category-name [lang=en] { color: var(--text); font-weight: 600; }
.category-name [lang=ru] { font-size: 11px; color: var(--muted); }
.pool-dot { position: absolute; top: 6px; left: 0; display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
.rule-library .rules-head { display: flex; flex-wrap: wrap; margin: 0; padding: 4px 2px 6px; }
.rule-library .rules-head h2 { margin: 0; color: var(--text); font-size: 13px; line-height: 1.35; overflow-wrap: anywhere; }
.rule-library .library-results-label { display: block; margin: 0 0 3px; color: var(--muted); font-size: 11px; }
.rule-library .result-count { color: var(--text); font-size: 12px; border-radius: 7px; padding: 4px 7px; background: var(--panel-raised); }
.rule-library .library-result-actions .text-button { min-height: 32px; padding-inline: 6px; }
.result-hint { margin: 0 2px 8px; }
.current-selection { display: flex; align-items: center; gap: 5px; min-width: 0; margin: 0 0 4px; padding: 2px 6px; border: 1px solid var(--line); border-radius: 9px; color: var(--muted); font-size: 11px; }
.current-selection > svg { flex: none; color: var(--accent); }
.selection-name { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px; flex: 1; min-width: 0; }
.selection-name small { font-size: 10px; }
.selection-name strong { color: var(--text); font-size: 12px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.selection-name b { font: 11px ui-monospace, monospace; color: var(--accent); flex: none; }
.remove-rule { display: inline-flex; justify-content: center; align-items: center; gap: 3px; color: var(--danger); min-width: 44px; min-height: 44px; padding-inline: 3px; background: transparent; border: 0; border-radius: 7px; font-size: 11px; flex: none; }
.remove-rule:hover { background: #402530; }
.rule-library .library-tier-panel { margin-bottom: 8px; border-radius: 10px; }
.rule-library .library-tiers > button { min-height: 36px; }
.rule-library .status-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; margin-bottom: 4px; padding: 2px; background: var(--well); border: 1px solid var(--line); border-radius: 10px; }
.rule-library .status-tabs button { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 3px; min-height: 36px; padding: 4px 0; border: 0; border-radius: 7px; background: transparent; color: var(--muted); font-size: 11px; cursor: pointer; }
.status-tabs b { font-size: 13px; font-variant-numeric: tabular-nums; }
.rule-library .status-tabs button:hover { background: var(--panel-raised); }
.rule-library .status-tabs button[aria-pressed=true] { background: var(--accent-wash); color: var(--accent); }
.rule-library .rules-list { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; gap: 3px; padding: 2px; }
.rule-library .rule-row { grid-template-columns: 18px minmax(0, 1fr) auto; gap: 6px; min-height: 48px; padding: 6px 7px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel-raised); color: var(--text); }
.rule-library .rule-row.chosen { border-color: var(--accent); background: var(--accent-wash); }
.rule-library .rule-row:hover { border-color: var(--accent); }
.rule-library .rule-row svg { filter: none; }
.rule-row small { display: block; font-size: 11px; color: var(--muted); margin-top: 3px; line-height: 1.3; }
.rule-row small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.rule-row .custom-tag { color: var(--accent); font-size: 10px; font-weight: 650; }
.rule-row strong { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rule-meta { display: grid; grid-template-columns: auto auto; justify-content: end; justify-items: end; align-items: center; gap: 3px; font-size: 10px; }
.rule-meta span { grid-column: 1 / -1; padding: 2px 5px; border-radius: 5px; background: var(--well); color: var(--muted); }
.rule-library .rule-meta .show { color: var(--success); background: #19332f; }
.rule-library .rule-meta .hide { color: var(--danger); background: #402530; }
.selected-mark { color: var(--accent); }
.library-empty { display: grid; justify-items: center; gap: 8px; padding: 20px 8px; text-align: center; color: var(--muted); border: 1px dashed var(--line); border-radius: 12px; font-size: 12px; }
.library-empty strong { color: var(--text); font-size: 14px; }
.library-empty p { margin: 0; line-height: 1.4; }
.library-empty button { min-height: 44px; padding: 6px; color: var(--accent); }
.rule-library button:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
@container library (min-width: 480px) {
  .rule-library .library-category-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .rule-library .price-tiers .library-category-grid { grid-template-columns: repeat(3,minmax(0,1fr)); }
}
</style>
