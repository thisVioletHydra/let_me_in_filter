<template>
  <section class="progression page-body">
    <header class="page-head">
      <h1>Что скрыто на картах</h1>
      <div class="reset-box">
        <template v-if="confirming">
          <span>Сбросить все «Мои правила»?</span>
          <button class="reset" @click="resetAll">Да, сбросить</button>
          <button @click="confirming = false">Отмена</button>
        </template>
        <button v-else-if="removed && !ownCount" @click="restore">↶ Отменить сброс</button>
        <button v-else class="reset" :disabled="!ownCount" :title="ownCount ? 'Убрать все «Мои правила»' : 'Своих правил пока нет'" @click="confirming = true">Вернуть всё по умолчанию</button>
      </div>
      <button @click="emit('back')">← Все предметы</button>
    </header>
    <div class="plot">
      <h2>Уровень зоны</h2>
      <small>Длина полосы · число правил скрытия</small>
      <button v-for="step in steps" :key="step.level" :aria-pressed="level === step.level" @click="select(step.level)">
        <strong>{{ step.level }}{{ step.level === 80 ? '+' : '' }}</strong>
        <span>T{{ step.level - 64 }}</span>
        <i><b :style="{ width: step.total / maximum * 100 + '%' }"></b></i>
        <em>{{ step.total }}</em>
        <span class="change">{{ step.label }}</span>
      </button>
    </div>
    <div class="summary">
      <h2>Зона {{ level }}{{ level === 80 ? '+' : '' }} · карта T{{ level - 64 }}</h2>
      <div class="pinned">
        <span v-for="name in visible" :key="name" :data-peek="name"><img :src="spriteFor(name)" draggable="false" alt="">{{ name }}</span>
        <strong v-if="visible.length">На всех уровнях</strong>
      </div>
      <label><Search :size="16" /><input ref="search" v-model="query" type="search" placeholder="Найти предмет или группу…" aria-label="Поиск по правилам скрытия" @keydown.esc="query = ''"></label>
    </div>
    <MapChanges ref="panel" :level="level" :tiers="baseTiers" :pools="pools" :names="itemNames" :sprite-for="spriteFor" />
    <div ref="list" class="breakdown">
      <section v-for="block in blocks" :key="block.level">
        <h3>{{ block.level === level ? 'Начинают скрываться' : block.level > level ? 'Будут скрываться' : 'Уже скрываются' }} · с {{ block.level }} ур. <span>Т{{ block.level - 64 }}</span></h3>
        <article v-for="entry in block.entries" :key="entry.rule.id">
          <div>
            <strong v-if="entry.tier" class="tier">{{ entry.tier }}</strong>
            <button v-if="entry.pool" class="category" :title="`Настроить всю группу «${entry.label}»`" @click="editPool(entry)">{{ entry.label }} ⚙</button>
            <strong v-else>{{ entry.label }}</strong>
            <span v-if="entry.pool && !entry.tier" class="no-tier" title="Фиксированный порог, в тиры F, E, D не входит">вне тиров</span>
            <em v-if="entry.changed" class="changed">изменено</em>
            <small v-if="entry.rule.id > 0">№{{ entry.rule.id }}</small>
          </div>
          <p v-if="entry.extra">{{ entry.extra }}</p>
          <div v-if="entry.names.length" class="names">
            <button v-for="name in entry.names" :key="name" :data-peek="name" :aria-label="`Настроить: ${name}`" @click="editItem(entry, name)">
              <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false">{{ name }}
            </button>
          </div>
          <details v-if="!entry.names.length"><summary>Условия правила</summary><code>{{ entry.conditions.join(' · ') }}</code></details>
          <button v-if="!entry.names.length" class="adjust" @click="editGroup(entry)">Вернуть или изменить уровень</button>
        </article>
      </section>
      <p v-if="!blocks.length">Нет подходящих правил для выбранного уровня.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import type { Rule } from '#filter/core/studio';
import type { ChangedRule } from './map-changes.ts';

import { Search } from 'lucide-vue-next';
import { computed, ref, useTemplateRef } from 'vue';
import { command, conditions, rulePool, tags } from '#filter/core/studio';
import { poolLabels } from '#market/tiers';
import { previewDrop } from '../../shared/studio/drop-preview.ts';
import { useBaseRulesStore, previewRules, saveBaseRules } from '../../shared/studio/base-rules.ts';
import { groupTarget, useMapChangesStore, saveMapChanges } from './map-changes.ts';

import MapChanges from './MapChanges.vue';

const { changes: mapChanges } = storeToRefs(useMapChangesStore());
const { rules: baseRules } = storeToRefs(useBaseRulesStore());

const props = defineProps<{ rules: Rule[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const level = ref(79);
const query = ref('');
const search = useTemplateRef<HTMLInputElement>('search');
const list = useTemplateRef<HTMLElement>('list');

function select(value: number): void {
  level.value = value;
  list.value?.scrollTo(0, 0);
}

const confirming = ref(false);
const removed = ref<{ changes: typeof mapChanges.value, gear: typeof baseRules.value }>();
const ownCount = computed(() => mapChanges.value.length + baseRules.value.length);

function resetAll(): void {
  removed.value = { changes: mapChanges.value, gear: baseRules.value };
  saveMapChanges([]);
  saveBaseRules([]);
  confirming.value = false;
}

function restore(): void {
  if (removed.value) {
    saveMapChanges(removed.value.changes);
    saveBaseRules(removed.value.gear);
  }

  removed.value = undefined;
}

const panel = useTemplateRef<InstanceType<typeof MapChanges>>('panel');
// The page shows the rules with the visitor's changes applied.
const shownRules = computed(() => previewRules(props.rules));

type Card = { rule: Rule, names: string[], label: string, extra: string, start: number };

function gemLevels(entry: Card): number[] {
  const found = /Уровень камня ([\d, ]+)/u.exec(entry.extra);

  return found ? found[1].split(',').map(Number) : [];
}

function editItem(entry: Card, name: string): void {
  const levels = gemLevels(entry);
  const label = levels.length ? `${name} (ур. камня ${levels.join(', ')})` : name;
  panel.value?.openTarget({ target: name, kind: 'item', gemLevels: levels, label });
}

function editGroup(entry: Card): void {
  const label = [entry.label, entry.extra].filter(Boolean).join(', ');
  panel.value?.openTarget({ target: groupTarget(entry.rule), kind: 'group', gemLevels: [], label });
}

function editPool(entry: Card & { pool?: string }): void {
  panel.value?.openTarget({ target: entry.pool ?? '', kind: 'pool', gemLevels: [], label: `Вся группа «${entry.label}»` });
}

// What the published filter hides, before any choice of the visitor.
const baseHides = computed(() => props.rules.filter((rule) => rule.enabled && /^Hide\b/u.test(rule.header)));
const baseTiers = computed(() => {
  const starts = new Map<string, number>();

  for (const rule of baseHides.value) {
    const tier = /Market tier (\w+)/u.exec(rule.header)?.[1];
    const start = Number(/^>=\s*(\d+)/u.exec(command(rule, 'AreaLevel'))?.[1] ?? 0);
    if (tier && start)
      starts.set(tier, Math.min(start, starts.get(tier) ?? start));
  }

  return [...starts].map(([name, start]) => ({ name, start }));
});
const pools = computed(() => [...new Set(props.rules.map((rule) => rulePool(rule)).filter((pool) => pool !== undefined))]
  .map((id) => ({ id, label: poolLabels[id] ?? id }))
  .sort((a, b) => a.label.localeCompare(b.label, 'ru')));
const itemNames = computed(() => [...new Set(props.rules.filter((rule) => rulePool(rule) !== undefined || command(rule, 'AreaLevel'))
  .flatMap((rule) => tags(rule, 'BaseType')))].sort());

// The last step stands for level 80 and above, so later custom levels are listed there too.
const reach = (value: number): number => value === 80 ? 84 : value;

const entries = computed(() => shownRules.value.flatMap((rule: ChangedRule) => {
  if (!rule.enabled || !/^Hide\b/u.test(rule.header))
    return [];

  const match = /^(>=|>)\s*(\d+)\b/u.exec(command(rule, 'AreaLevel'));
  if (match === null)
    return [];

  const start = Number(match[2]) + Number(match[1] === '>');
  const names = tags(rule, 'BaseType');
  const header = rule.origin ?? rule.header;
  const tier = /Market tier (\w+)/u.exec(header)?.[1];
  const pool = rulePool({ ...rule, header });
  const changed = rule.origin !== undefined;
  const classes = tags(rule, 'Class');
  const waystone = command(rule, 'WaystoneTier');
  const gear = command(rule, 'Rarity') === 'Normal Magic';
  const rare = ['== Rare', '== Magic'].includes(command(rule, 'Rarity')) && classes.length > 0;
  const lines = conditions(rule);
  const extra = lines.filter((line) => !/^\s*(AreaLevel|Class|BaseType)\b/u.test(line))
    .join(' · ')
    .replace('GemLevel ==', 'Уровень камня')
    .replace('StackSize', 'Размер стопки')
    .replace('ItemLevel', 'Уровень предмета')
    .replace('Rarity Normal Magic', 'Обычные и волшебные')
    .replace('Rarity == Rare', 'Редкие ниже T3 и без тира')
    .replace('Sockets <= 2', 'до 2 гнёзд')
    .replace('Rarity == Magic', 'Волшебные')
    .replace('Identified False · UnidentifiedItemTier <= 2', 'неопознанные ниже T3 и без тира')
    .replace('Identified True', 'опознанные')
    .replace('WaystoneTier', 'Тир камня');
  const label = pool ? poolLabels[pool] ?? pool : waystone ? 'Путевые камни' : gear || rare ? 'Экипировка' : classes.join(', ') || 'Предметы';
  const text = [label, tier, extra, ...lines].join(' ').toLowerCase();

  return [{ start, names, tier, pool, label, extra, text, changed, conditions: lines, rule }];
}));

const steps = computed(() => Array.from({ length: 16 }, (_, index) => {
  const value = 80 - index;
  const active = entries.value.filter((entry) => entry.start <= reach(value));
  const changes = active.filter((entry) => entry.start === value);
  const tiers = [...new Set(changes.map((entry) => entry.tier).filter(Boolean))];
  const label = tiers.join(' · ') || (changes.length ? '+' + changes.length : '');

  return { level: value, total: active.length, label };
}));
const maximum = computed(() => steps.value[0].total || 1);
// Gem rules differ only by their level, so each would get a card of its own. They merge into one card, like the runes.
function mergeGemLevels<T extends { label: string, changed: boolean, tier?: string, extra: string, names: string[] }>(group: T[]): T[] {
  const gems = new Map<string, { card: T, levels: number[] }>();
  const result: T[] = [];

  for (const entry of group) {
    const match = /Уровень камня (\d+)/u.exec(entry.extra);
    if (match === null) {
      result.push(entry);
      continue;
    }

    const key = [entry.label, entry.tier, entry.changed, entry.extra.replace(/Уровень камня \d+/u, '')].join('|');
    const found = gems.get(key);
    if (found) {
      found.card.names = [...new Set([...found.card.names, ...entry.names])];
      found.levels.push(Number(match[1]));
    } else {
      const card = { ...entry, names: [...entry.names] };
      gems.set(key, { card, levels: [Number(match[1])] });
      result.push(card);
    }
  }

  for (const { card, levels } of gems.values())
    card.extra = card.extra.replace(/Уровень камня \d+/u, 'Уровень камня ' + [...new Set(levels)].sort((a, b) => a - b).join(', '));

  return result;
}

const blocks = computed(() => {
  const term = query.value.toLowerCase().trim();
  const active = entries.value.filter((entry) => entry.start <= reach(level.value) && entry.text.includes(term));

  return [...Map.groupBy(active, (entry) => entry.start)]
    .sort(([a], [b]) => b - a)
    .map(([start, group]) => ({ level: start, entries: mergeGemLevels(group) }));
});
const visible = computed(() => ['Vaal Orb', 'Orb of Alchemy', 'Exalted Orb', 'Greater Exalted Orb'].filter((base) => {
  const rules = shownRules.value.filter((rule) => !command(rule, 'BaseType') || tags(rule, 'BaseType').includes(base));

  return steps.value.every((step) => {
    const result = previewDrop(rules, {
      base,
      areaLevel: step.level,
      itemClass: 'Stackable Currency',
      rarity: 'Normal',
      itemLevel: step.level,
      stack: 1,
      gemLevel: 0,
      waystoneTier: 0,
      quality: 0,
      sockets: 0,
      identified: true,
    });

    return result.rule.header.startsWith('Show');
  });
}));

defineExpose({ focus: () => search.value?.select() });
</script>

<style scoped src="./progression.css"></style>
