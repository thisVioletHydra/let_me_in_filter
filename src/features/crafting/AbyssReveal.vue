<template>
  <!-- A window beside the card: the item stays lit, the rest waits until a modifier is chosen. -->
  <dialog ref="dialog" class="reveal" closedby="none" aria-label="Выбери свойство" tabindex="-1" @cancel.prevent="back" @close="show" @keydown="keys">
    <div class="shade" aria-hidden="true" :style="hole" />
    <div class="window" :style="place">
      <header>
        <span>Выбери свойство</span>
        <button v-if="echo" type="button" class="again" title="Omen of Abyssal Echoes" @click="again"><RefreshCw :size="12" /> Перебросить <em>Abyssal Echoes</em></button>
      </header>
      <p v-if="markEstimate" class="estimate" role="note">Пример раскрытия Mark of the Abyssal Lord. Игра повышает тир, но точный порог и шансы неизвестны. Здесь обычный пул кости, не гарантия тира или свойства. <a href="https://poe2db.tw/us/Mark_of_the_Abyssal_Lord" target="_blank" rel="noopener noreferrer">Источник</a></p>
      <div class="tools">
        <button type="button" title="Только посмотреть: в игре такого нет, омен и деньги не тратятся" aria-keyshortcuts="R" @click="look"><Shuffle :size="13" /> Другие варианты <kbd aria-hidden="true">R</kbd></button>
        <button type="button" :aria-pressed="listed" @click="listed = !listed"><List :size="13" /> Что может выпасть</button>
      </div>
      <!-- The list lies over the three choices and takes their room, so the window keeps its size. -->
      <div class="choices">
      <div v-if="listed" class="all">
        <p v-if="markEstimate">Примерный пул без шансов. Свойства от Бездны зелёные.</p>
        <p v-else-if="!rows.some(row => row.share !== undefined)">Примерный пул симулятора. Для части тиров или весов нет надёжных данных: проценты не показываем.</p>
        <p v-else>Доля по весам PoE2DB, приблизительно. Свойства от Бездны зелёные.</p>
        <ul>
          <li v-for="row in rows" :key="`${row.abyss}|${row.text}`" :class="{ abyss: row.abyss }">
            <span>{{ row.text }}</span>
            <small>T{{ row.tiers[0] }}{{ row.tiers[1] > row.tiers[0] ? `–T${row.tiers[1]}` : '' }}</small>
            <small>{{ markEstimate ? '—' : row.share === undefined ? 'вес неизвестен' : `≈${(row.share * 100).toFixed(1)}%` }}</small>
          </li>
        </ul>
      </div>
      <button v-for="(option, index) in options" :key="index" type="button" class="option" :aria-keyshortcuts="String(index + 1)" @click="emit('take', index)"
        @pointerenter="emit('peek', option)" @pointerleave="emit('peek')" @focus="emit('peek', option)" @blur="emit('peek')">
        <ModTier :data="data" :item="item" :mod="option" />
        <span class="words"><span class="en">{{ modText(item, option) }}</span><span v-if="option.ru" class="ru">{{ modText(item, option, option.ru) }}</span></span>
        <kbd aria-hidden="true">{{ index + 1 }}</kbd>
      </button>
      </div>
    </div>
    <button type="button" class="reveal-undo" :style="undoPlace" :disabled="!canUndo" title="Отменить раскрытие" aria-keyshortcuts="Escape" @click="back"><Undo2 :size="17" /> Шаг назад <kbd aria-hidden="true">Esc</kbd></button>
  </dialog>
</template>

<script setup lang="ts">
// The three choices of the Well of Souls. Once opened, one of them has to be taken.
import type { CraftData, Item, Mod } from './sim/index.ts';

import { List, RefreshCw, Shuffle, Undo2 } from 'lucide-vue-next';
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { modText, possible } from './sim/index.ts';

import ModTier from './ModTier.vue';


const props = defineProps<{ data: CraftData, item: Item, options: Mod[], echo: boolean, anchor: HTMLElement | null, undoAnchor: HTMLElement | null, canUndo: boolean }>();
const emit = defineEmits<{ take: [index: number], again: [], look: [], back: [], peek: [option?: Mod] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const hole = ref<Record<string, string>>({});
const place = ref<Record<string, string>>({});
const undoPlace = ref<Record<string, string>>({});
const listed = ref(false);
const markEstimate = computed(() => props.item.mods.some(mod => mod.hidden && mod.markReplacement));
const rows = computed(() => listed.value ? possible(props.data, props.item) : []);
function look(): void {
  listed.value = false;
  emit('peek');
  emit('look');
  dialog.value?.focus();
}
const width = 420;
const gap = 12;

// Right of the card, where the omens are; left of it when the screen ends; a bottom sheet on a phone.
function locate(): void {
  const box = props.anchor?.getBoundingClientRect();
  if (box === undefined)
    return;

  const undoBox = props.undoAnchor?.getBoundingClientRect();
  // The normal action remains in layout but is inert while the modal is open.
  // Place the modal's accessible action precisely over it whenever it fits.
  const fits = undoBox && undoBox.top >= 8 && undoBox.bottom <= window.innerHeight - 8;
  undoPlace.value = window.innerWidth > 760 && fits
    ? { top: `${undoBox.top}px`, left: `${undoBox.left}px`, width: `${undoBox.width}px`, minHeight: `${undoBox.height}px` }
    : { bottom: '8px', left: window.innerWidth <= 760 ? '8px' : `${Math.max(8, Math.min(box.left, innerWidth - 190))}px` };
  hole.value = { top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px`, height: `${box.height}px` };
  if (window.innerWidth <= 760) {
    place.value = { right: '8px', bottom: '66px', left: '8px' };

    return;
  }

  const right = window.innerWidth - box.right - gap * 2;
  const room = right >= 320 ? right : box.left - gap * 2;
  const own = Math.min(width, room);
  const left = right >= 320 ? box.right + gap : box.left - gap - own;
  place.value = { top: `${Math.max(8, box.top)}px`, left: `${left}px`, width: `${own}px` };
}

// Keep the native modal focus trap; undo instead of letting the browser close the dialog alone.
function show(): void {
  if (dialog.value?.isConnected && !dialog.value.open)
    dialog.value.showModal();
}

function back(): void {
  if (!props.canUndo)
    return;

  emit('peek');
  emit('back');
}

function keys(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat === false)
      back();

    return;
  }

  // By the key, so the Russian layout works too.
  if (event.code === 'KeyR' && !event.metaKey && !event.ctrlKey)
    look();

  dialog.value?.querySelectorAll<HTMLButtonElement>('.option')[Number(event.key) - 1]?.focus();
}

function again(): void {
  emit('peek');
  emit('again');
  dialog.value?.focus();
}

// After a reload the card does not exist yet when the window does, and its size still changes with the
// fonts and the pictures: the place is found again each time.
const sizes = new ResizeObserver(locate);
watch(() => [props.anchor, props.undoAnchor] as const, ([card, undo]) => {
  sizes.disconnect();
  if (card === null)
    return;

  sizes.observe(card);
  if (undo) sizes.observe(undo);

  sizes.observe(document.documentElement);
  // The item has to be in sight while choosing; a phone has it above the sheet only at the very top.
  card.scrollIntoView({ block: window.innerWidth <= 760 ? 'start' : 'nearest' });
  locate();
}, { immediate: true, flush: 'post' });

onMounted(() => {
  show();
  dialog.value?.focus();
  locate();
  window.addEventListener('resize', locate);
  window.addEventListener('scroll', locate, true);
  window.addEventListener('load', locate, true);
  void document.fonts.ready.then(locate, locate);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', locate);
  window.removeEventListener('scroll', locate, true);
  window.removeEventListener('load', locate, true);
  sizes.disconnect();
});
</script>

<style scoped>
.reveal { position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; max-height: none; margin: 0; padding: 0; overflow: hidden; border: 0; background: transparent; color: var(--text); outline: none; }
.reveal::backdrop { background: transparent; }
.reveal-undo { position: fixed; z-index: 2; display: inline-flex; justify-content: center; align-items: center; gap: 4px; min-height: 40px; padding: 7px 4px; font-size: 12px; white-space: nowrap; border: 1px solid #e8956a; color: #ffb58c; background: var(--canvas); box-shadow: 0 0 0 3px #e8956a29; }
.reveal-undo:focus-visible, .reveal-undo:hover:not(:disabled) { outline: 2px solid #e8956a; outline-offset: 2px; }
.reveal-undo:disabled { opacity: .5; cursor: default; }
.reveal-undo kbd { color: inherit; }
.reveal-undo svg { flex: none; }
/* The dark is the shadow of a hole cut where the card lies. */
.shade { position: fixed; border-radius: 16px; box-shadow: 0 0 0 200vmax #000b; pointer-events: none; }
.window { position: fixed; display: grid; gap: 6px; padding: 10px; border: 1px solid #8fe08f66; border-radius: 16px; background: var(--canvas); box-shadow: 0 18px 40px #000c; max-height: calc(100dvh - 16px); overflow: auto; }
.estimate { color: var(--muted); font-size: 12px; line-height: 1.35; margin: 0; padding: 6px 8px; border-left: 2px solid var(--gold); background: var(--card); }
.estimate a { color: var(--gold); }
.tools { display: flex; flex-wrap: wrap; gap: 4px; }
.tools button { display: inline-flex; flex: auto; justify-content: center; align-items: center; gap: 5px; height: 28px; padding: 0 8px; font-size: 12px; }
.tools button[aria-pressed=true] { border-color: #8fe08f; }
.choices { position: relative; display: grid; gap: 6px; }
.all { position: absolute; z-index: 1; inset: 0; overflow: auto; overscroll-behavior: contain; border: 1px solid var(--stroke); border-radius: 3px; background: var(--canvas); scrollbar-width: thin; }
.all p { margin: 0; padding: 6px 8px; color: var(--muted); font-size: 11px; }
.all ul { margin: 0; padding: 0; list-style: none; }
.all li { display: grid; grid-template-columns: minmax(0, 1fr) 52px 76px; gap: 6px; align-items: center; padding: 4px 8px; border-top: 1px solid var(--stroke); font-size: 12px; line-height: 1.25; white-space: pre-line; }
.all li.abyss > span { color: #8fe08f; }
.all small { color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; text-align: right; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px; min-height: 26px; padding: 0 4px; color: #8fe08f; font-size: 14px; font-weight: 700; }
button { font: inherit; color: inherit; border: 1px solid var(--stroke); border-radius: 10px; background: var(--card); cursor: pointer; }
.again { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; color: var(--muted); font-size: 12px; font-weight: 400; }
.again em { color: #8fe08f; font-style: normal; }
.option { display: grid; grid-template-columns: max-content minmax(0, 1fr) auto; align-items: center; column-gap: 10px; height: 100px; overflow: hidden; padding: 6px 8px; text-align: left; }
.option:hover, .option:focus-visible { border-color: #8fe08f; outline: none; background: var(--panel-raised); }
/* Mark, ranges, words and the key each have a column of their own: nothing lies on anything. */
.option :deep(.mark) { grid-template-columns: max-content; }
.option :deep(small) { grid-template-columns: 30px 66px; }
.words { display: grid; row-gap: 3px; min-width: 0; line-height: 1.25; overflow-wrap: anywhere; white-space: pre-line; }
.en { color: #8fe08f; font-size: 13.5px; }
.ru { color: var(--muted); font-size: 11.5px; }
kbd { min-width: 18px; border: 1px solid var(--stroke); border-radius: 5px; color: var(--muted); font: 11px/18px inherit; text-align: center; }
@media (max-width: 760px) { .window { max-height: calc(100dvh - 74px); } .reveal-undo { min-height: 44px; } .option { grid-template-columns: max-content minmax(0, 1fr); height: 94px; } kbd { display: none; } }
</style>
