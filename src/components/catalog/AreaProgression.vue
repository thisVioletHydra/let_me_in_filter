<template>
  <section class="progression">
    <header>
      <h1>Что скрыто на картах</h1>
      <button class="own-rules" @click="emit('bases')">⚙ Настроить свои правила</button>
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
      <p>{{ changeText }}</p>
      <div v-if="activeTiers.length" class="tier-list">
        <span>Частично скрыты</span>
        <button v-for="tier in activeTiers" :key="tier.name" @click="select(tier.start)">{{ tier.name }} · с {{ tier.start }} ур.</button>
      </div>
      <div class="pinned">
        <span v-for="name in visible" :key="name"><img :src="spriteFor(name)" draggable="false" alt="">{{ name }}</span>
        <strong v-if="visible.length">На всех уровнях</strong>
      </div>
      <label><Search :size="16" /><input ref="search" v-model="query" type="search" placeholder="Найти предмет или группу…" aria-label="Поиск по правилам скрытия" @keydown.esc="query = ''"></label>
      <small>Учитываются включённые правила Hide с нижним порогом зоны. Более ранние правила показа имеют приоритет.</small>
    </div>
    <div ref="list" class="breakdown">
      <section v-for="block in blocks" :key="block.level">
        <h3>{{ block.level === level ? 'Начинают скрываться' : 'Уже скрываются' }} · с {{ block.level }} ур. <span>Т{{ block.level - 64 }}</span></h3>
        <article v-for="entry in block.entries" :key="entry.rule.id">
          <div>
            <strong v-if="entry.tier" class="tier">{{ entry.tier }}</strong>
            <strong>{{ entry.label }}</strong>
            <small>№{{ entry.rule.id }}</small>
          </div>
          <p v-if="entry.extra">{{ entry.extra }}</p>
          <div v-if="entry.names.length" class="names">
            <span v-for="name in entry.names" :key="name">
              <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false">{{ name }}
            </span>
          </div>
          <details v-if="!entry.names.length"><summary>Условия правила</summary><code>{{ entry.conditions.join(' · ') }}</code></details>
        </article>
      </section>
      <p v-if="!blocks.length">Нет подходящих правил для выбранного уровня.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Rule } from '#filter/core/studio';

import { Search } from 'lucide-vue-next';
import { computed, ref, useTemplateRef } from 'vue';
import { command, conditions, rulePool, tags } from '#filter/core/studio';
import { poolLabels } from '#market/tiers';
import { previewDrop } from '../../studio/drop-preview.ts';

const props = defineProps<{ rules: Rule[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [], bases: [] }>();
const level = ref(79);
const query = ref('');
const search = useTemplateRef<HTMLInputElement>('search');
const list = useTemplateRef<HTMLElement>('list');

function select(value: number): void {
  level.value = value;
  list.value?.scrollTo(0, 0);
}

const entries = computed(() => props.rules.flatMap((rule) => {
  if (!rule.enabled || !/^Hide\b/u.test(rule.header))
    return [];

  const match = /^(>=|>)\s*(\d+)\b/u.exec(command(rule, 'AreaLevel'));
  if (match === null)
    return [];

  const start = Number(match[2]) + Number(match[1] === '>');
  const names = tags(rule, 'BaseType');
  const tier = /Market tier (\w+)/u.exec(rule.header)?.[1];
  const pool = rulePool(rule);
  const classes = tags(rule, 'Class');
  const waystone = command(rule, 'WaystoneTier');
  const gear = command(rule, 'Rarity') === 'Normal Magic';
  const lines = conditions(rule);
  const extra = lines.filter((line) => !/^\s*(AreaLevel|Class|BaseType)\b/u.test(line))
    .join(' · ')
    .replace('GemLevel ==', 'Уровень камня')
    .replace('StackSize', 'Размер стопки')
    .replace('ItemLevel', 'Уровень предмета')
    .replace('Rarity Normal Magic', 'Обычные и волшебные')
    .replace('WaystoneTier', 'Тир камня');
  const label = pool ? poolLabels[pool] ?? pool : waystone ? 'Путевые камни' : gear ? 'Экипировка' : classes.join(', ') || 'Предметы';
  const text = [label, tier, extra, ...lines].join(' ').toLowerCase();

  return [{ start, names, tier, label, extra, text, conditions: lines, rule }];
}));

const steps = computed(() => Array.from({ length: 16 }, (_, index) => {
  const value = 80 - index;
  const active = entries.value.filter((entry) => entry.start <= value);
  const changes = active.filter((entry) => entry.start === value);
  const tiers = [...new Set(changes.map((entry) => entry.tier).filter(Boolean))];
  const label = tiers.join(' · ') || (changes.length ? '+' + changes.length : '');

  return { level: value, total: active.length, label };
}));
const maximum = computed(() => steps.value[0].total || 1);
const activeTiers = computed(() => {
  const tiers = new Map<string, number>();

  for (const entry of entries.value) {
    if (entry.tier && entry.start <= level.value)
      tiers.set(entry.tier, Math.min(entry.start, tiers.get(entry.tier) ?? Infinity));
  }

  return [...tiers].map(([name, start]) => ({ name, start })).sort((a, b) => a.start - b.start);
});
const changeText = computed(() => {
  const changed = entries.value.filter((entry) => entry.start === level.value);
  const tiers = [...new Set(changed.map((entry) => entry.tier).filter(Boolean))];

  if (tiers.length)
    return 'Часть предметов тира ' + tiers.join(', ') + ' скрывается с этой зоны.';

  return changed.length ? 'С этого уровня действуют дополнительные условия скрытия.' : 'Новых скрытий нет. Действуют предыдущие пороги.';
});
// Gem rules differ only by their level, so each would get a card of its own. They merge into one card, like the runes.
function mergeGemLevels<T extends { label: string, tier?: string, extra: string, names: string[] }>(group: T[]): T[] {
  const gems = new Map<string, { card: T, levels: number[] }>();
  const result: T[] = [];

  for (const entry of group) {
    const match = /Уровень камня (\d+)/u.exec(entry.extra);
    if (match === null) {
      result.push(entry);
      continue;
    }

    const key = [entry.label, entry.tier, entry.extra.replace(/Уровень камня \d+/u, '')].join('|');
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
  const active = entries.value.filter((entry) => entry.start <= level.value && entry.text.includes(term));

  return [...Map.groupBy(active, (entry) => entry.start)]
    .sort(([a], [b]) => b - a)
    .map(([start, group]) => ({ level: start, entries: mergeGemLevels(group) }));
});
const visible = computed(() => ['Vaal Orb', 'Orb of Alchemy'].filter((base) => {
  const rules = props.rules.filter((rule) => !command(rule, 'BaseType') || tags(rule, 'BaseType').includes(base));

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

<style scoped src="../../styles/progression.css"></style>
