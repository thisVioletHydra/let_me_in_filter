<template>
  <div class="base">
    <button type="button" class="open" aria-haspopup="dialog" @click="show">
      <BaseThumbnail v-if="current.art" :file="current.art" class="preview" />
      <span><b>{{ current.name }}</b><small>{{ current.cls }}</small></span>
      <ChevronDown :size="16" />
    </button>
    <label>ур. <input v-model.number="level" type="number" min="1" max="100" aria-label="Уровень предмета"></label>
  </div>
  <dialog ref="dialog" aria-label="Выбор базы" @click.self="hide" @keydown="steer">
    <div class="window">
      <header>
        <input ref="search" v-model="query" type="search" placeholder="Название базы или свойство на русском или английском" aria-label="Поиск базы">
        <button type="button" aria-label="Закрыть" @click="hide"><X :size="18" /></button>
      </header>
      <div class="choices" role="group" aria-label="Тип предмета">
        <button v-for="slot in classes" :key="slot.name" type="button" :aria-label="slot.name" :data-tip="english ? slot.name : slot.label"
          :aria-pressed="!query && slot.name === cls" @click="choose(slot.name)">
          <svg v-if="slot.path" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="slot.path" />
          </svg>
          <component :is="extraIcons.get(slot.name) ?? LayoutGrid" v-else aria-hidden="true" />
          <small>{{ slot.count }}</small>
        </button>
      </div>
      <div v-if="kinds.length > 1" class="choices kinds" role="group" aria-label="Тип защиты">
        <button v-for="name in ['', ...kinds]" :key="name" type="button" :aria-label="name || 'Любая защита'"
          :data-tip="english ? (name || 'Any defence') : name ? name.split(' + ').map(stat => protections.get(stat)?.label).join(' + ') : 'Любая защита'"
          :aria-pressed="name === kind" @click="kind = name">
          <LayoutGrid v-if="!name" aria-hidden="true" />
          <template v-else>
            <component v-for="stat in name.split(' + ')" :key="stat" :is="protections.get(stat)?.icon" aria-hidden="true" />
          </template>
        </button>
      </div>
      <div ref="grid" class="tiles">
        <button v-for="(entry, index) in shown" :key="baseKeys.get(entry)" type="button" :class="{ active: index === active, chosen: entry === current }" @click="pick(entry)">
          <BaseThumbnail v-if="entry.art" :file="entry.art" />
          <b :title="entry.ru">{{ entry.name }}</b>
          <small>ур. {{ entry.level }}<template v-if="mainNumber(entry)"> · {{ mainNumber(entry) }}</template></small>
          <span v-for="(line, i) in entry.implicits" :key="i" class="implicit">
            <ModTerm v-if="entry.implicitsRu[i]" :en="line" :ru="entry.implicitsRu[i]" />
            <template v-else>{{ line }}</template>
          </span>
          <History v-if="recent.includes(entry.name)" class="mark" :size="13" aria-label="Недавняя" />
        </button>
        <p v-if="!shown.length">Ничего не найдено.</p>
      </div>
      <button v-if="hidden" type="button" class="all" @click="all = true">Показать все: ещё {{ hidden }}</button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// The window of bases in place of the native lists: search, pictures and the main number of each base.
import { Axe, ChevronDown, Feather, HandMetal, History, LayoutGrid, Orbit, Pickaxe, Shield, Sparkles, X } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';

import type { Base } from '../../studio/crafting-sim/data.ts';
import { english } from '../../i18n/locale.ts';
import { baseClasses } from '#studio/crafting-sim/presets';
import BaseThumbnail from './BaseThumbnail.vue';
import ModTerm from '../shared/ModTerm.vue';
import slotIcons from '../../data/slot-icons.json';
import { defence, findBases, mainNumber, rankBases, strongBases } from './base-list.ts';

const props = defineProps<{ bases: Base[], current: Base }>();
const level = defineModel<number>('level', { required: true });
const emit = defineEmits<{ pick: [base: Base] }>();

const key = 'craft-recent-bases';
const stored = () => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as string[];
  } catch {
    return [];
  }
};
const recent = ref(stored());
const paths = new Map(Object.entries(slotIcons));
const extraIcons = new Map([['Claw', HandMetal], ['Flail', Orbit], ['One Hand Axe', Axe], ['Two Hand Axe', Pickaxe]]);
const protections = new Map([
  ['Armour', { icon: Shield, label: 'Броня' }],
  ['Evasion', { icon: Feather, label: 'Уклонение' }],
  ['Energy Shield', { icon: Sparkles, label: 'Энергетический щит' }],
]);
// Variants with different implicits share a name. Keep the original index across filters.
const baseKeys = computed(() => new Map(props.bases.map((base, index) => [base, index])));
const classes = computed(() => [...Map.groupBy(props.bases, base => base.cls)].map(([name, bases]) => {
  const label = baseClasses[name] ?? name;
  const path = paths.get(name === 'Body Armour' ? 'Доспехи' : name === 'Crossbow' ? 'Арбалеты' : label);

  return { name, label, path, count: bases.length };
}));
const cls = ref(props.current.cls);
const kind = ref('');
const query = ref('');
const all = ref(false);
const active = ref(0);

const listed = computed(() => query.value.trim() ? findBases(props.bases, query.value) : rankBases(props.bases.filter(base => base.cls === cls.value), recent.value));
const kinds = computed(() => query.value.trim() ? [] : [...new Set(listed.value.map(defence).filter(Boolean))].sort());
const kinded = computed(() => kind.value ? listed.value.filter(base => defence(base) === kind.value) : listed.value);
const shown = computed(() => all.value || query.value.trim() ? kinded.value : strongBases(kinded.value, recent.value));
const hidden = computed(() => kinded.value.length - shown.value.length);
watch([query, cls, kind], () => (active.value = 0));

const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const search = useTemplateRef<HTMLInputElement>('search');
const grid = useTemplateRef<HTMLElement>('grid');

function choose(name: string): void {
  cls.value = name;
  kind.value = '';
  query.value = '';
  all.value = false;
}
function show(): void {
  choose(props.current.cls);
  dialog.value?.showModal();
  search.value?.focus();
}
function hide(): void {
  dialog.value?.close();
}
function pick(base: Base): void {
  recent.value = [base.name, ...recent.value.filter(name => name !== base.name)].slice(0, 6);
  try {
    localStorage.setItem(key, JSON.stringify(recent.value));
  } catch {
    // A full or closed storage only loses the list of recent bases.
  }
  hide();
  emit('pick', base);
}
// Arrows walk the tiles by rows and columns, Enter takes the marked one; Esc is the dialog's own.
function steer(event: KeyboardEvent): void {
  const tiles = [...grid.value?.querySelectorAll('button') ?? []];
  const columns = tiles.filter(tile => tile.offsetTop === tiles[0]?.offsetTop).length || 1;
  const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
  const move = moves[event.key];
  if (event.key === 'Enter' && event.target === search.value && shown.value[active.value]) {
    event.preventDefault();
    pick(shown.value[active.value]!);
  }
  if (move === undefined || event.target !== search.value)
    return;
  event.preventDefault();
  active.value = Math.min(tiles.length - 1, Math.max(0, active.value + move));
  void nextTick(() => tiles[active.value]?.scrollIntoView({ block: 'nearest' }));
}
</script>

<style scoped>
.base { display: flex; gap: 8px; align-items: center; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 5px 11px; }
input { min-width: 0; padding: 7px 10px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); }
label input { width: 62px; }
.open { display: flex; flex: 1; min-width: 0; align-items: center; gap: 10px; height: 52px; text-align: left; }
.open .preview { width: 38px; }
.open > span:not(.preview) { display: grid; flex: 1; line-height: 1.25; }
.open small, small { color: var(--muted); font-size: 11.5px; }
dialog { width: min(1040px, calc(100vw - 24px)); max-width: none; height: min(640px, calc(100dvh - 24px)); max-height: none; margin: auto; padding: 0; border: 1px solid var(--stroke); border-radius: 16px; background: var(--panel); color: var(--text); }
dialog::backdrop { background: #000a; }
.window { display: flex; flex-direction: column; gap: 8px; box-sizing: border-box; height: 100%; padding: 12px; }
header { display: flex; gap: 8px; }
header input { flex: 1; }
.window { container-type: inline-size; }
.window .choices { margin: 0; }
.window .choices button:is(:hover, :focus-visible)::after { content: attr(data-tip); max-width: min(215px, 50cqw); white-space: normal; width: max-content; }
.window .kinds { grid-template-columns: repeat(auto-fit, minmax(78px, 1fr)); }
.window .kinds button { display: flex; align-items: center; justify-content: center; gap: 3px; min-height: 32px; }
.window .kinds button:last-child::after { right: 0; left: auto; }
@media (max-height: 520px) { .window { overflow-y: auto; } .tiles { min-height: 145px; } }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(180px, 100%), 1fr)); grid-auto-rows: max-content; align-content: start; gap: 6px; flex: 1; min-height: 0; overflow: auto; }
.tiles button { position: relative; display: grid; justify-items: center; align-content: start; gap: 2px; padding: 8px 6px; line-height: 1.2; }
.tiles b { font-size: 12.5px; font-weight: 600; }
.implicit { margin-top: 4px; font-size: 12px; line-height: 1.45; white-space: pre-line; color: var(--accent); overflow-wrap: anywhere; }
.tiles button.chosen { border-color: #f08a24; }
.tiles button.active, .tiles button:hover { border-color: var(--accent); background: var(--accent-wash); }
.mark { position: absolute; top: 6px; right: 6px; color: var(--muted); }
.all { flex: none; }
</style>
<style scoped src="../../styles/slot-choices.css"></style>
