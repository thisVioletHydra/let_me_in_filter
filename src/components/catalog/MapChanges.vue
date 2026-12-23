<template>
  <div class="map-changes">
    <div class="tier-list">
      <span>Тиры целиком</span>
      <button v-for="tier in tierStates" :key="tier.name" :class="{ edited: tier.change }" :title="`Настроить весь тир ${tier.name}`" @click="editTier(tier.name)">
        {{ tier.name }} · {{ tier.state }}{{ tier.change ? ' · изменено' : '' }} ⚙
      </button>
    </div>

    <div class="mine">
      <strong>Мои изменения</strong>
      <button class="add" @click="add">
        + Добавить
      </button>
      <template v-if="mapChanges.length">
        <span v-for="change in mapChanges" :key="change.kind + change.target + change.gemLevels">
          <button title="Изменить" @click="open(change)">{{ change.label }} · {{ stateText(change.hideFrom) }}</button>
          <button :aria-label="'Отменить: ' + change.label" title="Отменить" @click="undo(change)">↺</button>
        </span>
        <button v-if="!confirming" class="reset" @click="confirming = true">
          Вернуть всё по умолчанию
        </button>
      </template>
      <p v-if="confirming" role="alert">
        Сбросить изменения только этой страницы? «Мои базы» и «Редактор правил» останутся.
        <button class="reset" @click="resetAll">Да, вернуть</button>
        <button @click="confirming = false">Отмена</button>
      </p>
      <p v-else-if="removed.length && !mapChanges.length" role="status">
        Эта страница снова по умолчанию.
        <button @click="restore">Отменить сброс</button>
      </p>
      <small v-if="mapChanges.length > 1">Если настройки спорят: предмет сильнее набора, набор сильнее группы, группа сильнее тира.</small>
    </div>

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
import type { MapChange } from '../../studio/map-changes.ts';

import { computed, ref } from 'vue';
import { mapChanges, sameTarget, saveMapChanges, setMapChange } from '../../studio/map-changes.ts';

const props = defineProps<{
  level: number,
  // Tiers that the published filter hides by zone, with their first level.
  tiers: { name: string, start: number }[],
  pools: { id: string, label: string }[],
  names: string[],
}>();

const allTiers = ['A', 'B', 'C', 'D', 'E', 'F'];
const kinds = [['tier', 'Тир'], ['pool', 'Группа'], ['set', 'Свой набор']] as const;
const editing = ref<MapChange>();
const adding = ref(false);
const confirming = ref(false);
const removed = ref<MapChange[]>([]);

const stateText = (hideFrom?: number): string => hideFrom ? `скрывать с ${hideFrom} ур.` : 'показывать всегда';

const tierStates = computed(() => {
  const changed = mapChanges.value.filter((change) => change.kind === 'tier').map((change) => change.target);
  const names = [...new Set([...props.tiers.map((tier) => tier.name), ...changed])].sort().reverse();

  return names.map((name) => {
    const change = mapChanges.value.find((entry) => entry.kind === 'tier' && entry.target === name);
    const base = props.tiers.find((tier) => tier.name === name);
    const changedState = change?.hideFrom ? `с ${change.hideFrom} ур.` : 'всегда';

    return { name, change, state: change ? changedState : `с ${base?.start} ур.` };
  });
});

function open(change: MapChange): void {
  adding.value = false;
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

function start(kind: 'tier' | 'pool' | 'set'): void {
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
    removed.value = [];
  }

  editing.value = undefined;
}

function undo(change: MapChange): void {
  saveMapChanges(mapChanges.value.filter((entry) => !sameTarget(entry, change)));
  editing.value = undefined;
}

function resetAll(): void {
  removed.value = mapChanges.value;
  saveMapChanges([]);
  confirming.value = false;
  editing.value = undefined;
}

function restore(): void {
  saveMapChanges(removed.value);
  removed.value = [];
}

defineExpose({ openTarget });
</script>

<style scoped src="../../styles/map-changes.css"></style>
