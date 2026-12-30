<template>
  <div class="map-changes">
    <RuleList title="Мои правила" :rows="rows" @open="openRow" @toggle="toggleEnabled" @remove="removeRow" @move="move">
      <template #top>
        <div class="tier-list">
          <span>Тир целиком</span>
          <button v-for="tier in tierStates" :key="tier.name" :class="{ edited: tier.change }" :title="`Настроить весь тир ${tier.name}`" @click="editTier(tier.name)">
            {{ tier.name }} · {{ tier.state }}
          </button>
        </div>
      </template>
      <p v-if="!rows.length" class="hint">
        Нажми на предмет в списке или добавь правило.
      </p>
      <p v-else-if="rows.some((row) => !row.fixed)" class="hint">
        Верхнее правило главнее.
      </p>
      <p v-if="deleted" class="hint" role="status">
        Удалено: {{ deleted.label }}
        <button @click="deleted.restore(); deleted = undefined">Отменить</button>
      </p>
      <button class="add" @click="add">
        + Добавить
      </button>
    </RuleList>

    <form v-if="gear" class="editor" aria-label="Правило для экипировки" @submit.prevent="applyGear">
      <div v-if="adding">
        <button v-for="[kind, text] in kinds" :key="kind" type="button" :aria-pressed="kind === 'gear'" @click="start(kind)">{{ text }}</button>
      </div>
      <strong>{{ baseRuleSummary(gear) }}</strong>
      <EquipmentForm v-model="gear" />
      <div>
        <button type="submit" class="primary" :disabled="!gear.rarities.length">Применить</button>
        <button type="button" @click="gear = undefined">Отмена</button>
      </div>
    </form>

    <form v-if="editing" class="editor" aria-label="Настройка показа" @submit.prevent="apply">
      <template v-if="adding">
        <strong>Добавить свою настройку</strong>
        <div>
          <button v-for="[kind, text] in kinds" :key="kind" type="button" :aria-pressed="editing.kind === kind" @click="start(kind)">{{ text }}</button>
        </div>
        <select v-if="editing.kind === 'tier'" aria-label="Тир" :value="editing.target" @change="pickTier">
          <option v-for="tier in allTiers" :key="tier" :value="tier">Тир {{ tier }}</option>
        </select>
        <select v-if="editing.kind === 'pool'" aria-label="Группа" :value="editing.target" @change="pickPool">
          <option v-for="pool in pools" :key="pool.id" :value="pool.id">{{ pool.label }}</option>
        </select>
      </template>
      <strong v-else>{{ editing.label }}</strong>

      <template v-if="editing.kind === 'set'">
        <input v-model="editing.label" type="text" aria-label="Название набора" placeholder="Название набора">
        <input type="text" list="map-item-names" aria-label="Добавить предмет в набор" placeholder="Начни писать название предмета…" @change="addName" @keydown.enter.prevent="addName">
        <datalist id="map-item-names">
          <option v-for="name in names" :key="name" :value="name"></option>
        </datalist>
        <div>
          <button v-for="name in editing.names" :key="name" type="button" :title="`Убрать: ${name}`" @click="editing.names = editing.names?.filter((entry) => entry !== name)">{{ name }} ×</button>
        </div>
      </template>

      <div>
        <button type="button" :aria-pressed="!editing.hideFrom" @click="editing.hideFrom = undefined">Показывать всегда</button>
        <button type="button" :aria-pressed="Boolean(editing.hideFrom)" @click="editing.hideFrom ??= Math.min(level + 1, 84)">Скрывать с уровня зоны</button>
      </div>
      <div v-if="editing.hideFrom" class="slider">
        <input v-model.number="editing.hideFrom" type="range" min="65" max="84" aria-label="Скрывать с уровня зоны">
        <output>{{ editing.hideFrom }}</output>
      </div>
      <p>{{ editing.hideFrom ? 'Видно в зонах до ' + (editing.hideFrom - 1) + ' уровня включительно.' : 'Видно на любой карте.' }} {{ scopeNote }}</p>
      <div>
        <button type="submit" class="primary" :disabled="editing.kind === 'set' && !editing.names?.length">Применить</button>
        <button type="button" @click="editing = undefined">Отмена</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import type { BaseRule } from '../../shared/studio/base-rules.ts';
import type { MapChange } from './map-changes.ts';
import type { RuleRow } from '../../shared/components/RuleList.vue';

import { computed, ref } from 'vue';
import { useMapChangesStore, moveMapChange, sameTarget, saveMapChanges, setMapChange } from './map-changes.ts';
import { useBaseRulesStore, baseRuleSummary, newBaseRule, saveBaseRules } from '../../shared/studio/base-rules.ts';

import RuleList from '../../shared/components/RuleList.vue';
import EquipmentForm from './EquipmentForm.vue';

const { changes: mapChanges } = storeToRefs(useMapChangesStore());
const { rules: baseRules } = storeToRefs(useBaseRulesStore());

const props = defineProps<{
  level: number,
  // Tiers that the published filter hides by zone, with their first level.
  tiers: { name: string, start: number }[],
  pools: { id: string, label: string }[],
  names: string[],
  spriteFor: (name: string) => string | undefined,
}>();

const allTiers = ['A', 'B', 'C', 'D', 'E', 'F'];
const kinds = [['tier', 'Тир'], ['pool', 'Группа'], ['set', 'Свой набор'], ['gear', 'Экипировка']] as const;
// A draft of an equipment rule. Only one of the two editors is open.
const gear = ref<BaseRule>();
const editing = ref<MapChange>();
const adding = ref(false);
const deleted = ref<{ label: string, restore: () => void }>();

const stateText = (hideFrom?: number): string => hideFrom ? `скрывать с ${hideFrom} ур.` : 'показывать всегда';

const tierStates = computed(() => {
  const changed = mapChanges.value.filter((change) => change.kind === 'tier').map((change) => change.target);
  const names = [...new Set([...props.tiers.map((tier) => tier.name), ...changed])].sort().reverse();

  return names.map((name) => {
    const change = mapChanges.value.find((entry) => entry.kind === 'tier' && entry.target === name);
    const base = props.tiers.find((tier) => tier.name === name);
    const changedState = change?.hideFrom ? `с ${change.hideFrom}` : 'всегда';

    return { name, change, state: change ? changedState : `с ${base?.start}` };
  });
});

function open(change: MapChange): void {
  adding.value = false;
  gear.value = undefined;
  editing.value = { ...change, names: change.names && [...change.names] };
}

// Opens the saved choice for this target, or a new one that shows it always.
function openTarget(change: MapChange): void {
  open(mapChanges.value.find((own) => sameTarget(own, change)) ?? change);
}

function tierChange(tier: string): MapChange {
  return { target: tier, kind: 'tier', gemLevels: [], label: `Весь тир ${tier}` };
}

function poolChange(id: string): MapChange {
  const label = props.pools.find((pool) => pool.id === id)?.label ?? id;

  return { target: id, kind: 'pool', gemLevels: [], label: `Вся группа «${label}»` };
}

function editTier(tier: string): void {
  openTarget(tierChange(tier));
}

function openGear(rule: BaseRule): void {
  editing.value = undefined;
  gear.value = { ...rule, rarities: [...rule.rarities], classes: [...rule.classes] };
}

function applyGear(): void {
  const rule = gear.value;
  if (rule === undefined)
    return;

  const known = baseRules.value.some((entry) => entry.id === rule.id);
  saveBaseRules(known ? baseRules.value.map((entry) => entry.id === rule.id ? rule : entry) : [...baseRules.value, rule]);
  deleted.value = undefined;
  gear.value = undefined;
}

function start(kind: typeof kinds[number][0]): void {
  if (kind === 'gear') {
    openGear(newBaseRule(Math.max(0, ...baseRules.value.map((rule) => rule.id)) + 1));
    adding.value = true;

    return;
  }

  if (kind === 'tier')
    openTarget(tierChange('E'));
  else if (kind === 'pool')
    openTarget(poolChange(props.pools[0]?.id ?? ''));
  else
    open({ target: `set-${Date.now()}`, kind: 'set', gemLevels: [], label: '', names: [] });

  adding.value = true;
}

function add(): void {
  start('tier');
}

function pickTier(event: Event): void {
  openTarget(tierChange((event.target as HTMLSelectElement).value));
  adding.value = true;
}

function pickPool(event: Event): void {
  openTarget(poolChange((event.target as HTMLSelectElement).value));
  adding.value = true;
}

function addName(event: Event): void {
  const field = event.target as HTMLInputElement;
  const found = props.names.find((name) => name.toLowerCase() === field.value.trim().toLowerCase());
  const change = editing.value;
  if (found === undefined || change === undefined)
    return;

  change.names = [...new Set([...change.names ?? [], found])];
  field.value = '';
}

const scopeNote = computed(() => {
  const change = editing.value;
  if (change === undefined)
    return '';

  if (change.kind === 'item')
    return 'Остальные предметы группы не меняются.';

  if (change.kind === 'set')
    return 'Только выбранные предметы.';

  const spared = change.hideFrom && change.kind !== 'group' ? ' Тиры S и дороже не скрываются.' : '';
  if (change.kind === 'tier')
    return `Считается по текущей цене: предмет, попавший в тир ${change.target}, тоже подчинится. Базовая валюта «вне тиров» (Exalted Orb и другая) сюда не входит.${spared}`;

  return `Меняется вся группа, во всех тирах.${spared}`;
});

function apply(): void {
  const change = editing.value;
  if (change) {
    const label = change.label.trim() || `Набор: ${change.names?.join(', ')}`;
    setMapChange({ ...change, label });
    deleted.value = undefined;
  }

  editing.value = undefined;
}

const rowId = (change: MapChange): string => [change.kind, change.target, ...change.gemLevels].join('|');
const gearPrefix = 'gear:';
// Choices about items come first, equipment rules after them. Each part has its own priority order.
const rows = computed<RuleRow[]>(() => [
  ...mapChanges.value.map((change) => ({
    id: rowId(change),
    title: change.label,
    note: stateText(change.hideFrom),
    image: change.kind === 'item' ? props.spriteFor(change.target) : undefined,
    item: change.kind === 'item' ? change.target : undefined,
    badge: change.kind === 'tier' ? change.target : change.kind === 'set' ? '★' : '◆',
    // A group without items never competes with another choice.
    fixed: change.kind === 'group' || mapChanges.value.filter((entry) => entry.kind !== 'group').length < 2,
  })),
  ...baseRules.value.map((rule) => ({
    id: gearPrefix + rule.id,
    title: baseRuleSummary(rule),
    note: 'экипировка',
    color: rule.action === 'Show' ? rule.color : '#e0707a',
    enabled: rule.enabled,
    fixed: baseRules.value.length < 2,
  })),
]);
const indexOf = (id: string): number => mapChanges.value.findIndex((change) => rowId(change) === id);
const gearIndex = (id: string): number => baseRules.value.findIndex((rule) => gearPrefix + rule.id === id);

function openRow(id: string): void {
  const rule = baseRules.value[gearIndex(id)];
  if (rule) {
    adding.value = false;
    openGear(rule);
  } else {
    open(mapChanges.value[indexOf(id)]);
  }
}

function toggleEnabled(id: string): void {
  saveBaseRules(baseRules.value.map((rule) => gearPrefix + rule.id === id ? { ...rule, enabled: !rule.enabled } : rule));
}

// Removes one entry and remembers how to put it back.
function take<T>(list: T[], index: number, save: (next: T[]) => void, current: () => T[]): () => void {
  const entry = list[index];
  save(list.filter((_, position) => position !== index));

  return () => {
    const next = [...current()];
    next.splice(index, 0, entry);
    save(next);
  };
}

function removeRow(id: string): void {
  const label = rows.value.find((row) => row.id === id)?.title ?? '';
  const restore = gearIndex(id) >= 0
    ? take(baseRules.value, gearIndex(id), saveBaseRules, () => baseRules.value)
    : take(mapChanges.value, indexOf(id), saveMapChanges, () => mapChanges.value);
  deleted.value = { label, restore };
  editing.value = undefined;
  gear.value = undefined;
}

function move(id: string, to: number): void {
  const from = gearIndex(id);
  if (from < 0) {
    moveMapChange(indexOf(id), Math.min(to, mapChanges.value.length - 1));

    return;
  }

  const next = [...baseRules.value];
  next.splice(Math.max(0, to - mapChanges.value.length), 0, ...next.splice(from, 1));
  saveBaseRules(next);
}

defineExpose({ openTarget });
</script>

<style scoped src="./map-changes.css"></style>
