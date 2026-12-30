<template>
  <div class="rule-list">
    <header>
      <h2>{{ title }}</h2>
      <span>{{ rows.length }} {{ plural(rows.length) }}</span>
    </header>
    <slot name="top"></slot>
    <ol ref="list">
      <li v-for="(row, index) in rows" :key="row.id" :class="{ off: row.enabled === false, dragged: dragged === row.id, open: openId === row.id }">
        <div class="row">
          <button
            v-if="row.fixed !== true"
            type="button"
            class="handle"
            :aria-label="`Порядок: ${row.title}. Стрелки вверх и вниз меняют приоритет`"
            title="Перетащи: верхнее правило главнее"
            @pointerdown="grab($event, row.id)"
            @pointermove="drag"
            @pointerup="dragged = undefined"
            @pointercancel="dragged = undefined"
            @keydown.up.prevent="step(index, -1)"
            @keydown.down.prevent="step(index, 1)"
          >
            <GripVertical :size="16" />
          </button>
          <span v-else class="handle"></span>
          <input v-if="row.enabled !== undefined" type="checkbox" :checked="row.enabled" :aria-label="`Включено: ${row.title}`" @change="emit('toggle', row.id)">
          <button type="button" class="main" :aria-expanded="openId === undefined ? undefined : openId === row.id" @click="emit('open', row.id)">
            <img v-if="row.image" :data-peek="row.item" :src="row.image" alt="" draggable="false">
            <i v-else-if="row.color" :style="{ background: row.color }"></i>
            <b v-else-if="row.badge">{{ row.badge }}</b>
            <span><strong>{{ row.title }}</strong><small v-if="row.note">{{ row.note }}</small></span>
          </button>
          <button type="button" class="trash" :aria-label="`Удалить: ${row.title}`" title="Удалить" @click="emit('remove', row.id)">
            <Trash2 :size="16" />
          </button>
        </div>
        <slot name="details" :id="row.id"></slot>
      </li>
    </ol>
    <slot></slot>
  </div>
</template>

<script setup lang="ts">
import { GripVertical, Trash2 } from 'lucide-vue-next';
import { ref, useTemplateRef } from 'vue';

export type RuleRow = {
  // English name of the item the picture shows: it opens the mini card.
  item?: string,
  id: string,
  title: string,
  note?: string,
  image?: string,
  color?: string,
  badge?: string,
  enabled?: boolean,
  // Its place cannot change anything, so it gets no handle.
  fixed?: boolean,
};

const props = defineProps<{ title: string, rows: RuleRow[], openId?: string }>();
const emit = defineEmits<{ open: [id: string], remove: [id: string], toggle: [id: string], move: [id: string, to: number] }>();
const list = useTemplateRef<HTMLOListElement>('list');
const dragged = ref<string>();

function plural(count: number): string {
  const form = new Intl.PluralRules('ru-RU').select(count);

  return form === 'one' ? 'правило' : form === 'few' ? 'правила' : 'правил';
}

function step(index: number, direction: number): void {
  const to = index + direction;
  if (to >= 0 && to < props.rows.length)
    emit('move', props.rows[index].id, to);
}

// Pointer events cover both mouse and touch. The handle keeps the pointer while the rows change places.
function grab(event: PointerEvent, id: string): void {
  dragged.value = id;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

function drag(event: PointerEvent): void {
  if (dragged.value === undefined || list.value === null)
    return;

  const items = [...list.value.children];
  const to = items.findIndex((item) => {
    const box = item.getBoundingClientRect();

    return event.clientY >= box.top && event.clientY <= box.bottom;
  });
  const from = props.rows.findIndex((row) => row.id === dragged.value);
  if (to >= 0 && to !== from)
    emit('move', dragged.value, to);
}
</script>

<style scoped>
.rule-list { display: flex; flex-direction: column; min-block-size: 0; border: 1px solid var(--line); border-radius: 14px; background: var(--panel); overflow: hidden; }
header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 14px; border-block-end: 1px solid var(--line); }
h2 { margin: 0; font-size: 15px; }
header span { color: var(--muted); font-size: 12px; }
ol { flex: 0 1 auto; min-block-size: 0; overflow: auto; margin: 0; padding: 0; list-style: none; }
li { border-block-end: 1px solid var(--line); }
li.dragged { background: var(--panel-raised); }
li.open { background: var(--panel-raised); }
.row { display: flex; align-items: stretch; min-block-size: 48px; }
.row button { border: 0; border-radius: 0; background: transparent; color: inherit; cursor: pointer; }
.row button:hover, .row button:focus-visible { background: var(--panel-raised); }
.handle { flex: none; display: grid; place-items: center; inline-size: 34px; padding: 0; border-inline-end: 1px solid var(--line) !important; color: var(--muted); }
button.handle { cursor: grab; touch-action: none; }
input { align-self: center; margin-inline: 10px 0; inline-size: 16px; block-size: 16px; accent-color: var(--accent-solid); }
.main { flex: 1; min-inline-size: 0; display: flex; align-items: center; gap: 10px; padding: 6px 10px; text-align: start; }
.main > span { display: flex; flex-direction: column; min-inline-size: 0; }
strong { font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
small { font-size: 11px; color: var(--muted); }
img { flex: none; inline-size: 24px; block-size: 24px; object-fit: contain; }
i { flex: none; inline-size: 12px; block-size: 12px; border-radius: 50%; margin-inline: 6px; }
b { flex: none; display: grid; place-items: center; inline-size: 24px; block-size: 24px; border: 1px solid #947353; border-radius: 6px; background: #49372c; color: #ffcb92; font-size: 12px; }
.off .main { opacity: 0.45; }
.trash { flex: none; inline-size: 40px; display: grid; place-items: center; padding: 0; color: var(--muted) !important; }
.trash:hover { color: #ffb4ba !important; }
</style>
