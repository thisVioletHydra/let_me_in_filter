<template>
  <div class="board" :class="{ roomy, marked: marks?.length }">
    <div v-if="part !== 'sockets'" class="tools">
      <div v-slide-tab class="chips" role="group" aria-label="Что применить">
        <button v-for="entry in tabbed" :key="entry.name" type="button" :aria-pressed="opened === entry.name" :class="{ wanted: entry.list.some(name => wanted.includes(name)) }" @click="open(entry.name)"><component :is="tabIcon(entry.name)" :size="14" />{{ label(entry.name) }}</button>
      </div>
      <label class="orb-search"><Search :size="16" /><input v-model="query" type="search" data-update-kept placeholder="Найти…" aria-label="Поиск валюты"></label>
    </div>
    <div v-for="section in sections" :key="section.name" class="section" :class="section.kind" :data-group="section.name">
      <div v-if="section.chips" v-slide-tab class="chips small" role="group" aria-label="Вставки">
        <button v-for="entry in section.chips" :key="entry.name" type="button" :aria-pressed="section.name === entry.name" :class="{ wanted: entry.list.some(name => wanted.includes(name)) }" @click="socket = entry.name"><component :is="tabIcon(entry.name)" :size="14" />{{ label(entry.name) }}</button>
      </div>
      <h2 v-else-if="roomy && section.kind !== 'named'">{{ section.name }}</h2>
      <div v-if="section.name === morphGroup && !query.trim()" class="morph-intro">
        <div class="morph-controls"><details class="morph-guide"><summary>Как работает мета-крафт</summary><p>Меняют правила предмета, а не просто добавляют характеристики. Для применения нужна подходящая вещь с гнездом.</p>
        <details class="socket-bound-help"><summary><LockKeyhole :size="13" /> Socket-bound</summary><p>{{ boundNotice }}</p><p>{{ extractNotice }}</p><a href="https://poe2db.tw/us/Socket-bound_Augments" target="_blank" rel="noopener noreferrer">Источник: PoE2DB</a></details>
          <a href="https://poe2db.tw/us/Augment" target="_blank" rel="noopener noreferrer">Источник: PoE2DB</a>

        <details><summary>Свойство базы</summary><p>Не руна: Gloam Ring и Gloam Amulet меняют лимит самой базой (−1 префикс, +1 суффикс). У Dusk Ring и Dusk Amulet наоборот.</p><a href="https://poe2db.tw/us/Gloam_Ring" target="_blank" rel="noopener noreferrer">Gloam Ring</a> · <a href="https://poe2db.tw/us/Dusk_Ring" target="_blank" rel="noopener noreferrer">Dusk Ring</a></details>
        <details><summary>Источники механик</summary><div class="morph-links"><a href="https://poe2db.tw/us/Jewel_Socket" target="_blank" rel="noopener noreferrer">Jewel Socket</a><a href="https://poe2db.tw/us/Raven-Touched" target="_blank" rel="noopener noreferrer">Raven-Touched</a><a href="https://poe2db.tw/us/Aldurs_Legacy" target="_blank" rel="noopener noreferrer">Aldur’s Legacy</a></div></details></details>
          <button type="button" :aria-pressed="showAllMorphs" @click="allMorphs = !showAllMorphs">{{ showAllMorphs ? 'Только подходящие' : 'Показать все' }}</button>
        </div>
      </div>
      <p v-if="!section.list.length">{{ query ? 'Не найдено.' : 'Для этой базы нет.' }}</p>
      <div v-else-if="section.folders" class="folders">
        <fieldset v-for="folder in section.folders" :key="folder.name" class="folder">
          <legend :class="{ 'quality-legend': section.name === 'Качество' && folder.name === 'Качество' }">{{ folder.name }}</legend>
          <span v-for="row in folder.rows" :key="row[0]" class="family">
            <button v-for="name in row" :key="name" type="button" draggable="true" :data-peek="name" :data-peek-for="cls" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name) }"
              @pointerenter="emit('hover', name)" @pointerleave="emit('hover', '')" @click="emit('take', name)" @dblclick="emit('use', name)" @dragstart="$event.dataTransfer?.setData('text/plain', name)">
              <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" />
            </button>
          </span>
        </fieldset>
      </div>
      <div v-else class="grid" :class="{ morphs: section.name === morphGroup && !query.trim() }">
        <template v-for="name in section.list" :key="name"><div v-if="section.name === morphGroup && !query.trim()" class="meta-row" :class="{ reference: unavailable(name) }"><button type="button" :draggable="!unavailable(name)" :aria-disabled="unavailable(name) || undefined" :data-peek="name" :data-peek-for="cls" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name), off: off[name], bound: isBound(name) }" :data-peek-blocked="blocked[name]?.ru" :data-peek-blocked-en="blocked[name]?.en" :title="[english ? blocked[name]?.en : blocked[name]?.ru, off[name], morphRule(name)?.text, status(name), isBound(name) ? boundNotice : undefined].filter(Boolean).join(' · ')" @pointerenter="emit('hover', name)" @pointerleave="emit('hover', '')" @click="!unavailable(name) && emit('take', name)" @dblclick="!unavailable(name) && emit('use', name)" @dragstart="dragCurrency($event, name)">
          <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="20" /><span class="meta-label"><strong>{{ name }}</strong><span>{{ morphRule(name)?.text }}</span></span><em v-if="unavailable(name)" class="reference-tag">{{ status(name) }}</em><LockKeyhole v-if="isBound(name)" :size="12" :aria-label="boundNotice" />
        </button><details class="meta-details"><summary :aria-label="labelDetails(name)" :title="labelDetails(name)"><ChevronDown :size="16" /></summary><div><p>{{ morphRule(name)?.text }}</p><p>{{ status(name) }}<template v-if="off[name]"> · {{ mark(name) }}</template></p><p v-if="isBound(name)">{{ boundNotice }}</p></div></details></div>
        <button v-else type="button" :draggable="!unavailable(name)" :aria-disabled="unavailable(name) || undefined" :data-peek="name" :data-peek-for="cls" :data-peek-blocked="blocked[name]?.ru" :data-peek-blocked-en="blocked[name]?.en" :aria-label="name" :aria-pressed="held === name" :class="{ wanted: wanted.includes(name) && !blocked[name], off: off[name], blocked: blocked[name], bound: isBound(name) }" :title="[(english ? blocked[name]?.en : blocked[name]?.ru), off[name], morphRule(name)?.text, morphRule(name) ? status(name) : undefined, isBound(name) ? boundNotice : undefined].filter(Boolean).join(' · ') || undefined"
          @pointerenter="emit('hover', name)" @pointerleave="emit('hover', '')" @click="!unavailable(name) && emit('take', name)" @dblclick="!unavailable(name) && emit('use', name)" @dragstart="dragCurrency($event, name)">
          <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" /><span v-if="blocked[name]" class="blocked-mark" aria-hidden="true"><LockKeyhole :size="12" /></span><span v-if="isBound(name)" class="bound-mark" :aria-label="boundNotice"><LockKeyhole :size="11" /></span><span v-if="morphRule(name) && (section.kind === 'named' || section.name === morphGroup && !query.trim())" class="term"><strong>{{ name }}</strong><small>{{ morphRule(name)?.text }}</small><em>{{ status(name) }}</em><small v-if="off[name]">{{ mark(name) }}</small></span><span v-else-if="section.kind === 'named'" class="term">{{ name }}<small v-if="currencyReference[name]">{{ english ? currencyReference[name]!.en : currencyReference[name]!.ru }}</small><small v-else-if="off[name]">{{ mark(name) }}</small></span>
        </button></template>
      </div>
    </div>
    <!-- Under the vials while one is in hand: all its marks in sight, the card stays clear. -->
    <div v-if="marks?.length" class="marks">
      <p>Флакон случайно даст одно из этих свойств: {{ marks.length }}</p>
      <ul><li v-for="line in marks" :key="line.en">{{ line.en }}<small v-if="line.ru">{{ line.ru }}</small></li></ul>
    </div>
  </div>
</template>

<script setup lang="ts">
// The currency beside the card. A small window has tabs, a large one shows every group at once.
import type { Shelf } from './sim/index.ts';

import { ChevronDown, CircleDot, Droplets, FlaskConical, Gem, Hammer, Hexagon, LockKeyhole, Search, Shuffle, Sparkles, Star, Swords } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { english } from '#i18n/locale.ts';
import { currencyReference } from './currency-reference.ts';
import { essenceFolders, qualityFolders } from './essence-folders.ts';
import { boundNotice, extractNotice, isBound, morphGroup, morphRule, socketNames } from './sim/index.ts';
import { slideTab as vSlideTab } from './slide-tab.ts';


const props = defineProps<{ marks?: { en: string, ru: string }[], part?: 'main' | 'sockets', cls: string, shelves: Shelf[], extra: Shelf, roomy: boolean, held: string, wanted: string[], spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ take: [name: string], use: [name: string], hover: [name: string] }>();
const tab = defineModel<string>('tab', { required: true });
const query = defineModel<string>('query', { required: true });

// The socketables have a tab of their own: on a large window they stand apart, on the other side.
const socket = defineModel<string>('socket', { required: true });
function open(name: string): void {
  tab.value = name;
  if (socketNames.includes(name))
    socket.value = name;
}

// Stable shelf keys are stored in craft sessions; the tab caption can change independently.
// An open tab stays open whatever the item: only the person changes it.
const tabIcons = {
  'Сферы': CircleDot,
  'Эссенции': Droplets,
  'Сплавы': Hammer,
  'Кровь и железо': Swords,
  'Качество': Sparkles,
  'Руны': Hexagon,
  [morphGroup]: Shuffle,
  'Ядра душ': Gem,
  'Идолы': Star,
  'Другое': FlaskConical,
};
const labels = { exact: 'В симуляторе', approx: 'Приблизительно', guide: 'Только справка' };
const unavailable = (name: string) => Boolean(blocked.value[name]) || referenceOnly(name);
function dragCurrency(event: DragEvent, name: string): void {
  if (unavailable(name))
    event.preventDefault();
  else
    event.dataTransfer?.setData('text/plain', name);
}
const referenceOnly = (name: string) => Boolean(morphRule(name) && (off.value[name] || morphRule(name)?.mode === 'guide'));
const status = (name: string) => off.value[name] ? 'Только справка' : labels[morphRule(name)!.mode];
const tabIcon = (name: string) => tabIcons[name as keyof typeof tabIcons] ?? Gem;
const label = (name: string) => name === morphGroup ? 'Мета-крафт' : name;
const labelDetails = (name: string) => english ? `Details: ${name}` : `Подробнее: ${name}`;
const below = ['Качество', ...socketNames];
const tabbed = computed(() => props.shelves.filter(entry => props.roomy ? !below.includes(entry.name) : entry.list.length > 0 || ['Сплавы', 'Руны', morphGroup, 'Ядра душ', 'Идолы', 'Кровь и железо', tab.value].includes(entry.name)));
const opened = computed(() => tabbed.value.some(entry => entry.name === tab.value) ? tab.value : 'Сферы');
const blocked = computed<Record<string, { ru: string, en: string }>>(() => Object.assign({}, currencyReference, props.extra.blocked, ...props.shelves.map(entry => entry.blocked)));
const off = computed<Record<string, string>>(() => Object.assign({}, props.extra.off, ...props.shelves.map(entry => entry.off)));
// Only a search shows what is for other equipment, and says what for.
const mark = (name: string) => off.value[name]!.replace('Не для этой вещи, ', '');
const everyOf = (entry: Shelf) => [...entry.list, ...entry.hidden ?? []];
const allMorphs = ref<boolean>();
const morphShelf = computed(() => props.shelves.find(entry => entry.name === morphGroup));
const showAllMorphs = computed(() => allMorphs.value ?? !morphShelf.value?.list.length);
const shownItems = (entry: Shelf) => entry.name === morphGroup && showAllMorphs.value ? everyOf(entry) : entry.list;
// Essences and quality stand in folders; a search stays a list with names.
const sorted: Record<string, typeof essenceFolders> = { 'Эссенции': essenceFolders, 'Качество': qualityFolders };
const folders = (list: string[], name = opened.value) => query.value.trim() || list.length === 0 ? undefined : sorted[name]?.(list);
const sections = computed(() => {
  const text = query.value.trim().toLowerCase();
  const found = (list: string[]) => [...new Set(list)].filter(name => name.toLowerCase().includes(text));
  if (props.roomy) {
    const top = text ? found([...tabbed.value.flatMap(everyOf), ...Object.keys(currencyReference)]) : tabbed.value.find(entry => entry.name === opened.value)!.list;

    const sockets = props.shelves.filter(entry => socketNames.includes(entry.name) && (entry.name !== 'Другое' || entry.list.length > 0 || entry.name === socket.value));
    const shown = sockets.find(entry => entry.name === socket.value) ?? sockets[0]!;
    const quality = props.shelves.find(entry => entry.name === 'Качество')!;

    const split = [
      { name: opened.value, kind: 'named', list: top, folders: folders(top) },
      { name: shown.name, kind: 'icons rest', chips: sockets, list: found(text ? sockets.flatMap(everyOf) : shownItems(shown)) },
      { name: quality.name, kind: 'icons', list: found(text ? everyOf(quality) : quality.list), folders: folders(quality.list, quality.name) },
    ];

    // A large window puts the socketables on the other side of the card.
    return split.filter(section => section.kind.includes('rest') === (props.part === 'sockets'));
  }

  // The search of the tabbed view looks everywhere, the side column included.
  const list = text ? found([...props.shelves.flatMap(everyOf), ...everyOf(props.extra), ...Object.keys(currencyReference)]) : shownItems(props.shelves.find(entry => entry.name === opened.value)!);

  return [{ name: opened.value, kind: 'named', list, chips: undefined, folders: folders(list) }];
});
</script>

<style scoped>
.board { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; }
button, input { font: inherit; color: inherit; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); }
button { cursor: pointer; padding: 6px 12px; }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
.grid button.off { border-style: dashed; }
.grid small { display: block; color: var(--muted); font-size: 10.5px; line-height: 1.2; }
.chips button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.tools .orb-search input[type="search"] { min-width: 0; width: 100%; height: 36px; padding: 7px 10px 7px 34px; background: var(--well); }
.orb-search { position: relative; display: flex; align-items: center; min-width: 0; }
.orb-search svg { position: absolute; left: 11px; color: var(--muted); }
.tools { display: grid; align-items: center; gap: 8px; }
/* The search keeps a readable width: with no room beside the tabs it takes the next line. */
.roomy .tools { display: flex; flex-wrap: wrap; gap: 8px; }
.roomy .tools .chips { gap: 4px; }
.roomy .tools .chips button { padding: 6px 7px; gap: 4px; }
.roomy .orb-search { flex: 1 1 150px; }
.chips button { border-color: transparent; background: transparent; color: var(--muted); }
.chips button:hover { color: var(--text); }
.chips button { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 5px; }
.chips button svg { flex: none; color: var(--quiet); }
.chips button[aria-pressed="true"] svg { color: var(--accent); }
/* The backing of the open tab is a layer of its own, so it can travel; see slide-tab.ts. */
.chips button[aria-pressed=true] { z-index: 0; isolation: isolate; color: var(--text); background: transparent; }
.chips button[aria-pressed=true]::before { content: ''; position: absolute; z-index: -1; inset: -1px; border: 1px solid var(--accent); border-radius: inherit; background: var(--accent-wash); transform-origin: 0 0; pointer-events: none; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.small { gap: 6px; margin-bottom: 6px; }
.small button { padding: 3px 10px; font-size: 12.5px; }
h2 { margin: 0 0 4px; font-size: 13px; }
p { margin: 0; color: var(--muted); font-size: 12px; }
.folders { display: flex; flex-wrap: wrap; align-content: start; gap: 8px 6px; min-height: 0; }
.folder { display: flex; flex-wrap: wrap; gap: 4px 10px; min-width: 0; margin: 0; padding: 2px 6px 6px; border: 1px solid var(--stroke); border-radius: 12px; }
/* The quality shelf/tab already names this group. Keep its accessible legend without repeating the caption. */
.quality-legend { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
legend { padding: 0 5px; color: var(--muted); font-size: 11px; line-height: 14px; }
.family { display: flex; flex-wrap: wrap; gap: 4px; }
.family button { display: grid; place-items: center; width: 40px; height: 40px; padding: 3px; border-radius: 10px; }
.family button:hover { border-color: #c49b68; }
.family button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.family img { width: 100%; height: 100%; object-fit: contain; }
.roomy .icons .folders { align-content: start; min-height: 74px; }
.board:not(.roomy) .folders { height: clamp(340px, 100dvh - 330px, 640px); overflow: auto; padding-bottom: 22px; }
.grid { display: grid; align-content: start; gap: 6px; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
.grid button { display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 3px 8px; text-align: left; font-size: 12.5px; line-height: 1.25; }
.grid button:not([aria-pressed="true"]) { background: var(--card); }
.grid button:hover { border-color: #c49b68; }
.grid button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.grid img { flex: none; width: 26px; height: 26px; object-fit: contain; filter: drop-shadow(0 2px 3px #0009); }
.grid svg { flex: none; }
/* A cut row fades out instead of ending mid tile. */
.board:not(.roomy) .grid { height: clamp(340px, 100dvh - 330px, 640px); overflow: auto; padding-bottom: 22px; mask-image: linear-gradient(#000 calc(100% - 30px), transparent); }
/* The same height on either tab, so what lies below does not jump. */
.roomy .named { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; }
.roomy .named .folders { padding-bottom: 8px; }
.roomy .named .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.roomy .named .grid button { min-height: clamp(35px, (100dvh - 524px) / 9, 47px); padding: 2px 7px; font-size: clamp(12px, .76vw, 14px); line-height: 1.18; border-radius: 9px; }
.roomy .icons:not(.rest) { padding-top: 9px; border-top: 1px solid var(--stroke); }
.roomy .grid button:hover { background: var(--panel-raised); }
.roomy .named img { width: 29px; height: 29px; }
.icons .grid { grid-auto-rows: max-content; grid-template-columns: repeat(auto-fill, minmax(36px, 1fr)); gap: 4px; }
.icons .grid button { justify-content: center; aspect-ratio: 1; min-height: 0; padding: 2px; border-radius: 10px; }
.icons .grid img { width: 100%; height: 100%; }
/* Runes are many: they take the height that is left and scroll inside it. */
.roomy .rest { display: flex; flex: 1; flex-direction: column; min-height: 0; }
.roomy .rest .grid { flex: 1; min-height: 0; overflow: auto; padding-bottom: 14px; scrollbar-width: thin; mask-image: linear-gradient(#000 calc(100% - 20px), transparent); }
.roomy .icons:not(.rest) .grid { grid-template-columns: repeat(10, minmax(0, 1fr)); }
.roomy .icons:not(.rest) button { aspect-ratio: auto; height: 35px; }
.roomy .icons:not(.rest) img { width: 29px; height: 29px; }
/* Two rows of quality are kept, so a base with less of it does not move the runes' end. */
.roomy .icons:not(.rest) .grid { min-height: 74px; align-content: start; }
/* The league's currency stands three in a row, as in the game's exchange. */
.board .section[data-group="Кровь и железо"] .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.marks { flex: none; max-height: 60dvh; overflow: auto; padding: 6px 10px; border: 1px solid var(--line-hover); border-radius: 10px; background: #0b0e1af5; font-size: 12.5px; line-height: 1.3; scrollbar-width: thin; }
.marks p { margin: 0 0 4px; color: var(--text); font-weight: 700; font-size: 12.5px; }
.marks ul { margin: 0; padding: 0; color: #ff8a98; list-style: none; }
.marks li { padding-top: 4px; margin-top: 4px; border-top: 1px solid var(--stroke); }
/* Hover is off while the vial is in hand, so the translation stands in sight; the English site needs none. */
.marks small { display: block; color: var(--muted); font-size: 11.5px; }
:global(html[lang="en"] .marks small) { display: none; }
/* The vials take only their own height then, and the list follows right after them. */
.board.marked:not(.roomy) .grid { height: auto; max-height: clamp(130px, 100dvh - 440px, 420px); padding-bottom: 0; mask-image: none; }
.board.marked.roomy .named { flex: 0 1 auto; }
@container (min-width: 941px) {
  .board:not(.roomy) .chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: thin; padding: 2px; gap: 2px; }
  .board:not(.roomy) .chips button { flex: none; gap: 3px; padding: 4px 5px; font-size: 12px; }
  .board:not(.roomy) .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
  .board:not(.roomy) .grid button { font-size: 12px; padding: 2px 5px; line-height: 1.15; min-height: 36px; }
}
@container (max-width: 760px) {
  .chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 2px; }
  .chips button { flex: none; min-height: 42px; padding: 6px 8px; }
  .board:not(.roomy) .grid button, .family button { min-height: 44px; }
  .board:not(.roomy) .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .board .section[data-group="Кровь и железо"] .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.morph-intro { display: grid; gap: 5px; margin: 0 0 8px; font-size: 12px; }
.morph-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 5px; }
.morph-controls button { font-size: 11px; padding: 4px 8px; }
.grid button[aria-disabled="true"] { cursor: help; }
.board .grid button.blocked { color: var(--muted); background: var(--well); border-style: dashed; border-color: var(--stroke); box-shadow: none; }
.grid button.blocked img { filter: grayscale(1) opacity(.42); }
.grid button.blocked > svg { opacity: .5; }
.blocked-mark { position:absolute; top:3px; right:4px; color:var(--muted); pointer-events:none; }
.grid button.blocked .term { padding-right:10px; }
.morph-intro a { color: var(--accent); justify-self: start; }
.morph-intro details { color: var(--muted); }
.morph-links { display: flex; flex-wrap: wrap; gap: 6px; }
.morph-intro summary { cursor: pointer; color: var(--accent); }
.board .section .grid.morphs { display: flex; flex-direction: column; gap: 2px; height: auto; mask-image: none; padding-bottom: 4px; }
.meta-row { display: grid; grid-template-columns: minmax(0, 1fr) 34px; position: relative; border-bottom: 1px solid var(--stroke); }
.board .grid.morphs .meta-row button { justify-content: flex-start; height: auto; min-height: 39px; width: 100%; aspect-ratio: auto; padding: 2px 6px; border: 1px solid transparent; border-radius: 5px; background: transparent; }
.board .grid.morphs .meta-row button[aria-pressed="true"] { background: var(--accent-wash); border-color: var(--accent); }
.board .grid.morphs img { width: 26px; height: 26px; }
.meta-label { min-width: 0; display: grid; text-align: left; gap: 1px; }
.meta-label span { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }
.reference-tag { margin-inline-start: auto; color: var(--muted); font-size: 10px; line-height: 1.15; font-style: normal; }
.meta-row.reference .meta-label strong { color: var(--muted); }
.board.roomy:has(.grid.morphs) { overflow-y: auto; scrollbar-width: thin; }
.board.roomy .rest:has(.grid.morphs) { flex: none; }
.board .section .grid.morphs { flex: none; overflow: visible; }
.meta-details { display: contents; }
.meta-details summary { display: grid; place-items: center; min-height: 36px; cursor: pointer; color: var(--muted); list-style: none; }
.meta-details summary::-webkit-details-marker { display: none; }
.meta-details[open] summary svg { transform: rotate(180deg); }
.meta-details > div { grid-column: 1 / -1; padding: 4px 8px 8px 38px; }
.meta-details p + p { margin-top: 4px; }
.meta-details[open] p:first-child { color: var(--text); }
.morph-guide { flex: 1 1 auto; }
.morph-guide[open] { flex-basis: 100%; }
.morph-guide > :not(summary) { margin: 5px 0 0 8px; }
@container (max-width: 760px) { .meta-row { grid-template-columns: minmax(0, 1fr) 44px; } .meta-details summary, .board .grid.morphs .meta-row button { min-height: 44px; } }
.grid button { position: relative; }
.board .section.named .grid button.bound, .board .grid.morphs button.bound { padding-right: 20px; }
.bound-mark { position: absolute; top: 2px; right: 3px; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 50%; background: var(--panel-raised); color: #e3c394; pointer-events: none; }
.socket-bound-help summary svg { vertical-align: middle; color: #e3c394; }
</style>
