<template>
  <div :id="peekId" ref="card" class="item-peek" role="tooltip" popover="manual">
    <template v-if="peek && content">
      <header>
        <img v-if="ctx?.spriteFor(peek.name)" :src="ctx.spriteFor(peek.name)" alt="">
        <div>
          <b lang="en">{{ peek.name }}</b>
          <span v-if="content.ru" lang="ru">{{ content.ru }}</span>
          <small v-if="content.kind.en || content.kind.ru">{{ [content.kind.ru, content.kind.en].filter(Boolean).join(' · ') }}</small>
        </div>
      </header>
      <ul v-if="content.lines.length">
        <li v-for="(line, index) in content.lines" :key="index">
          <p v-if="line.ru" lang="ru">{{ line.ru }}</p>
          <p v-if="line.en" lang="en">{{ line.en }}</p>
        </li>
      </ul>
      <p v-if="content.more && content.lines.length" class="more">и ещё {{ content.more }} в карточке предмета</p>
      <p v-else-if="content.more" class="more">Свойства случайные, {{ content.more }} вариантов в карточке предмета</p>
      <p v-if="content.divines" class="price">≈ <CatalogPrice :divines="content.divines" :rates="ctx?.rates" /></p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { itemLines, itemUsage } from '../../studio/catalog/item-card.ts';
import { itemInfo, itemInfoEn } from '../../studio/catalog/studio-item-info.ts';
import { itemContextKey } from './item-context.ts';
import { hidePeek, peek, peekId } from './item-peek.ts';

import CatalogPrice from '../catalog/CatalogPrice.vue';

const shownLines = 3;
const rollPool = 12;
const ctx = inject(itemContextKey, null);
const card = useTemplateRef<HTMLElement>('card');
const unique = shallowRef<typeof import('./unique-peek.ts')>();

watch(peek, (current) => {
  if (current && ctx?.isUnique(current.name) && unique.value === undefined)
    void import('./unique-peek.ts').then((loaded) => {
      unique.value = loaded;
    }).catch(() => undefined);
});

function commonPeek(name: string) {
  const info = itemInfo(name);
  const en = itemInfoEn(name);

  return {
    ru: info?.ru,
    kind: { en: en?.kind, ru: info?.kind },
    lines: itemLines({ info, en }, ''),
    divines: ctx?.priceOf(name) ?? info?.estimate?.divines,
  };
}

// The same texts the item card of the catalog shows, cut down to a few lines.
const content = computed(() => {
  const name = peek.value?.name;
  if (name === undefined)
    return undefined;

  const info = itemInfo(name);
  const en = itemInfoEn(name);
  const own = ctx?.isUnique(name) ? unique.value?.uniquePeek(name) : commonPeek(name);
  if (own === undefined)
    return { ru: undefined, kind: { en: undefined, ru: undefined }, lines: [], more: 0, divines: undefined };

  // An item without stats still says how it is used.
  const usage = own.lines.length === 0 ? itemUsage({ info, en }) : undefined;
  const lines = usage ? [usage] : own.lines;

  // Jewels such as Heart of the Well list every roll they can get: three of them would say nothing about one item.
  if (lines.length > rollPool)
    return { ...own, lines: [], more: lines.length };

  return { ...own, lines: lines.slice(0, shownLines), more: Math.max(0, lines.length - shownLines) };
});

// Under the chip, or above it when there is no room below; never past the screen edges.
function place(): void {
  const element = card.value;
  const anchor = peek.value?.anchor;
  if (element === null || anchor === undefined)
    return;

  const gap = 8;
  const box = anchor.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = element;
  const below = box.bottom + gap;
  const top = below + height > window.innerHeight - gap && box.top - gap - height > 0 ? box.top - gap - height : below;
  const left = Math.min(Math.max(gap, box.left + box.width / 2 - width / 2), document.documentElement.clientWidth - width - gap);
  element.style.top = `${top}px`;
  element.style.left = `${left}px`;
}

watch([peek, content], async () => {
  const element = card.value;
  if (element === null)
    return;

  if (peek.value === undefined) {
    element.hidePopover();

    return;
  }

  await nextTick();
  if (peek.value === undefined)
    return;

  // Reopening puts the card above a dialog that was opened after it.
  element.hidePopover();
  element.showPopover();
  place();
});

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape')
    hidePeek();
}

function onPress(event: PointerEvent): void {
  if (peek.value && event.target instanceof Node && !peek.value.anchor.contains(event.target))
    hidePeek();
}

// Tabbing to a chip scrolls it into view: the card follows the focused chip and leaves with any other.
function onScroll(): void {
  const anchor = peek.value?.anchor;
  if (anchor?.matches(':focus-visible'))
    place();
  else
    hidePeek();
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('resize', hidePeek);
  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onPress);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll, { capture: true });
  window.removeEventListener('resize', hidePeek);
  window.removeEventListener('keydown', onKey);
  window.removeEventListener('pointerdown', onPress);
});
</script>

<style scoped>
.item-peek { position: fixed; inset: auto; margin: 0; width: min(300px, calc(100vw - 16px)); padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); color: var(--text); font-size: 12.5px; line-height: 1.4; text-align: left; box-shadow: 0 10px 28px #0008; pointer-events: none; }
.item-peek:popover-open { display: grid; gap: 8px; }
header { display: flex; gap: 10px; align-items: center; }
header img { width: 38px; height: 38px; object-fit: contain; }
header div { display: grid; min-inline-size: 0; }
header b { font-size: 14px; color: #ffe0b9; }
header small { font-size: 11px; color: var(--muted); }
ul { display: grid; gap: 6px; margin: 0; padding: 8px 0 0; list-style: none; border-block-start: 1px solid var(--line-hover); }
p { margin: 0; white-space: pre-line; }
[lang=en] + p, li p[lang=en] { color: var(--muted); }
li p[lang=en]:only-child { color: var(--text); }
.more { font-size: 11px; color: var(--muted); }
.price { font-weight: 700; }
</style>
