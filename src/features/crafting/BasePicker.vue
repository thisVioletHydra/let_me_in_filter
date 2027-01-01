<template>
  <div class="base">
    <button type="button" class="open" aria-haspopup="dialog" @click="show">
      <BaseThumbnail v-if="current?.art" :file="current.art" class="preview" />
      <span v-if="current"><b>{{ current.name }}</b><small>{{ current.cls }}</small></span>
      <span v-else><b>Выбрать базу</b><small>Предмет не выбран</small></span>
      <ChevronDown :size="16" />
    </button>
    <label v-if="current">ур. <input v-model.number="level" type="number" min="1" max="100" aria-label="Уровень предмета"></label>
  </div>
  <dialog ref="dialog" aria-label="Выбор базы" @click.self="hide" @keydown="steer">
    <div class="window">
      <header>
        <input ref="search" v-model="query" type="search" placeholder="Название базы или свойство на русском или английском" aria-label="Поиск базы">
        <button type="button" aria-label="Закрыть" @click="hide"><X :size="22" /></button>
      </header>
      <nav ref="nav" aria-label="Тип предмета">
        <section v-for="group in groups" :key="group.title">
          <h3>{{ group.title }}</h3>
          <button v-for="slot in group.slots" :key="slot.name" type="button" :data-class="slot.name" :aria-pressed="!query && slot.name === cls" @click="choose(slot.name)">
            <svg v-if="slot.path" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path :d="slot.path" />
            </svg>
            <component :is="extraIcons.get(slot.name) ?? LayoutGrid" v-else aria-hidden="true" />
            <span>{{ english ? slot.name : slot.label }}</span>
            <small>{{ slot.count }}</small>
          </button>
        </section>
      </nav>
      <div class="kinds" role="group" aria-label="Тип защиты">
        <template v-if="kinds.length > 1">
          <button v-for="name in ['', ...kinds]" :key="name" type="button" :data-kind="name" :aria-pressed="name === kind" @click="kind = name">
            <LayoutGrid v-if="!name" aria-hidden="true" />
            <template v-else>
              <component v-for="stat in name.split(' + ')" :key="stat" :is="protections.get(stat)?.icon" aria-hidden="true" />
            </template>
            <span>{{ kindName(name) }}</span>
          </button>
        </template>
      </div>
      <div ref="grid" class="tiles">
        <button v-for="(entry, index) in shown" :key="baseKeys.get(entry)" type="button" data-base :class="{ active: index === active, chosen: entry === current }" @click="pick(entry)">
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
        <i v-if="shown.length < kinded.length" :ref="more" class="more" />
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// The window of bases in place of the native lists: search, pictures and the main number of each base.
import type { Base } from './sim/index.ts';

import { storeToRefs } from 'pinia';
import { Axe, ChevronDown, Feather, HandMetal, History, LayoutGrid, Orbit, Pickaxe, Shield, Sparkles, X } from 'lucide-vue-next';
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import { armours, baseClasses, jewellery } from './sim/index.ts';
import { english } from '#i18n/locale.ts';
import { defence, findBases, mainNumber, offered, rankBases } from './base-list.ts';
import { useShown } from '#shared/use-shown.ts';
import { useRecentBasesStore } from './recent-bases.ts';

import BaseThumbnail from './BaseThumbnail.vue';
import ModTerm from '#shared/components/ModTerm.vue';
import slotIcons from '#shared/data/slot-icons.json';

const props = defineProps<{ bases: Base[], current?: Base }>();
const level = defineModel<number>('level', { required: true });
const emit = defineEmits<{ pick: [base: Base] }>();

const recentBases = useRecentBasesStore();
const { names: recent } = storeToRefs(recentBases);
const paths = new Map(Object.entries(slotIcons));
const extraIcons = new Map([['Claw', HandMetal], ['Flail', Orbit], ['One Hand Axe', Axe], ['Two Hand Axe', Pickaxe]]);
const protections = new Map([
  ['Armour', { icon: Shield, label: 'Броня' }],
  ['Evasion', { icon: Feather, label: 'Уклонение' }],
  ['Energy Shield', { icon: Sparkles, label: 'Энергетический щит' }],
]);
const listable = computed(() => offered(props.bases));
// Variants with different implicits share a name. Keep the original index across filters.
const baseKeys = computed(() => new Map(props.bases.map((base, index) => [base, index])));
const groups = computed(() => {
  const slots = [...Map.groupBy(listable.value, base => base.cls)].map(([name, bases]) => {
    const label = baseClasses[name] ?? name;
    const path = paths.get(name === 'Body Armour' ? 'Доспехи' : name === 'Crossbow' ? 'Арбалеты' : label);

    return { name, label, path, count: bases.length };
  });
  const worn = (name: string) => armours.includes(name);
  const trinket = (name: string) => [...jewellery, 'Belt'].includes(name);

  return [
    { title: 'Оружие', slots: slots.filter(slot => !worn(slot.name) && !trinket(slot.name)) },
    { title: 'Броня', slots: slots.filter(slot => worn(slot.name)) },
    { title: 'Бижутерия', slots: slots.filter(slot => trinket(slot.name)) },
  ];
});
const cls = ref(props.current?.cls ?? props.bases[0]?.cls ?? 'Ring');
const kind = ref('');
const query = ref('');
// Nothing is marked until the keyboard is used: a mark would look like a second choice.
const active = ref(-1);

const listed = computed(() => query.value.trim() ? findBases(listable.value, query.value) : rankBases(listable.value.filter(base => base.cls === cls.value), recent.value));
const kinds = computed(() => query.value.trim() ? [] : [...new Set(listed.value.map(defence).filter(Boolean))].sort());
const kinded = computed(() => kind.value ? listed.value.filter(base => defence(base) === kind.value) : listed.value);
const { shown, more } = useShown(kinded, () => props.current, [query, cls, kind]);
watch(query, text => (active.value = text.trim() ? 0 : -1));
watch([cls, kind], () => (active.value = -1));
watch([query, cls, kind], () => grid.value?.scrollTo({ top: 0 }), { flush: 'post' });

const kindName = (name: string) => english ? name || 'Any defence' : name ? name.split(' + ').map(stat => protections.get(stat)?.label).join(' + ') : 'Любая защита';

const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const search = useTemplateRef<HTMLInputElement>('search');
const grid = useTemplateRef<HTMLElement>('grid');
const nav = useTemplateRef<HTMLElement>('nav');

function choose(name: string): void {
  cls.value = name;
  kind.value = '';
  query.value = '';
}
function show(): void {
  choose(props.current?.cls ?? cls.value);
  dialog.value?.showModal();
  // A phone would raise its keyboard over half of the list.
  if (matchMedia('(pointer: fine)').matches)
    search.value?.focus({ preventScroll: true });

  // The window opens on the base in hand.
  void nextTick(() => {
    grid.value?.querySelector('.chosen')?.scrollIntoView({ block: 'center' });
    nav.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
}
defineExpose({ show });
function hide(): void {
  dialog.value?.close();
}
function pick(base: Base): void {
  recentBases.add(base.name);
  hide();
  emit('pick', base);
}
// Arrows walk the tiles by rows and columns, Enter takes the marked one; Esc is the dialog's own.
function steer(event: KeyboardEvent): void {
  const tiles = [...grid.value?.querySelectorAll<HTMLElement>('[data-base]') ?? []];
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
dialog { width: min(1600px, calc(100vw - 24px)); max-width: none; height: calc(100dvh - 24px); max-height: none; margin: auto; padding: 0; border: 1px solid var(--stroke); border-radius: 16px; background: var(--panel); color: var(--text); overflow: hidden; }
dialog::backdrop { background: #000a; }
.window { display: grid; grid-template-columns: 390px minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); gap: 10px 16px; box-sizing: border-box; height: 100%; padding: 14px; }
header { display: flex; grid-column: 1 / -1; gap: 10px; }
header input { flex: 1; padding: 11px 14px; font-size: 16px; }
header button { padding-inline: 14px; }
nav { grid-row: 2 / 4; min-height: 0; overflow-y: auto; }
section { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-bottom: 12px; }
h3 { grid-column: 1 / -1; margin: 0 0 2px; color: var(--muted); font-size: 12px; font-weight: 600; text-transform: uppercase; }
nav button { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 7px 8px; text-align: left; font-size: 13.5px; line-height: 1.2; }
nav span { flex: 1; min-width: 0; }
svg { flex: none; }
nav svg { width: 22px; height: 22px; }
/* The row keeps its place for a class without kinds of defence: the tiles do not jump. */
.kinds { display: flex; gap: 6px; min-height: 38px; overflow-x: auto; }
.kinds button { display: flex; flex: none; align-items: center; gap: 5px; font-size: 13px; }
.kinds svg { width: 18px; height: 18px; }
nav button[aria-pressed=true], .kinds button[aria-pressed=true] { border-color: #e3aa6e; background: #533b2b; color: #ffd1a3; }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(215px, 100%), 1fr)); grid-auto-rows: max-content; align-content: start; gap: 8px; min-height: 0; overflow: auto; scrollbar-gutter: stable; }
.tiles button { position: relative; display: grid; justify-items: center; align-content: start; gap: 3px; padding: 10px 8px; line-height: 1.25; }
.tiles :deep(.thumbnail) { width: 128px; }
.tiles b { font-size: 15px; font-weight: 600; }
.tiles small { font-size: 13px; }
.implicit { margin-top: 4px; font-size: 13.5px; line-height: 1.45; white-space: pre-line; color: var(--accent); overflow-wrap: anywhere; }
.tiles button:hover, .tiles button.active { border-color: var(--accent); }
.tiles button.chosen { border-color: #f08a24; box-shadow: inset 0 0 0 1px #f08a24; background: #533b2b80; }
.mark { position: absolute; top: 6px; right: 6px; color: var(--muted); }
.more { height: 1px; }
@media (max-height: 820px) and (min-width: 761px) {
  section { gap: 3px; margin-bottom: 6px; }
  nav button { padding-block: 3px; font-size: 13px; }
  nav svg { width: 19px; height: 19px; }
}
@media (max-width: 760px) {
  .window { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto minmax(0, 1fr); padding: 8px; gap: 8px; }
  nav { display: flex; grid-row: auto; gap: 6px; overflow-x: auto; }
  section { display: contents; }
  h3 { display: none; }
  nav button { flex: none; }
  .kinds { min-height: 34px; }
  .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tiles :deep(.thumbnail) { width: 92px; }
  .tiles b { font-size: 13px; }
  .implicit { font-size: 12px; }
}
</style>
