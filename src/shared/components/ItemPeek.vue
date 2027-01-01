<template>
  <div :id="peekId" ref="card" class="item-peek" role="tooltip" popover="manual">
    <template v-if="content">
      <header>
        <img v-if="content.icon" :src="content.icon" alt="" referrerpolicy="no-referrer">
        <div>
          <b lang="en">{{ content.name }}</b>
          <span v-if="content.ru" lang="ru">{{ content.ru }}</span>
          <small v-if="content.kind.en || content.kind.ru">{{ [content.kind.ru, content.kind.en].filter(Boolean).join(' · ') }}</small>
        </div>
      </header>
      <div v-if="peek?.anchor.dataset.peekBlocked" class="blocked-note">
        <p v-if="!english" lang="ru">{{ peek.anchor.dataset.peekBlocked }}</p>
        <p v-if="peek.anchor.dataset.peekBlockedEn" lang="en">{{ peek.anchor.dataset.peekBlockedEn }}</p>
      </div>
      <ul v-if="content.lines.length">
        <li v-for="(line, index) in content.lines" :key="index" :class="{ own: 'own' in line && line.own }">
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
import type { AugmentText } from '../peek/augment-words.ts';

import { computed, inject, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { english } from '#i18n/locale.ts';
import { itemLines, itemUsage } from '../catalog/item-card.ts';
import { itemInfo, itemInfoEn } from '../catalog/studio-item-info.ts';
import { fits } from '#features/crafting/sim/data.ts';
import { kindsRu, targetsRu } from '../peek/augment-words.ts';
import { itemContextKey } from '../peek/item-context.ts';
import { englishName } from '../peek/item-names.ts';
import { peek, peekId } from '../peek/item-peek.ts';
import { usePeekEvents } from '../peek/peek-events.ts';

import CatalogPrice from './CatalogPrice.vue';

const shownLines = 3;
const rollPool = 12;
const ctx = inject(itemContextKey, null);
const card = useTemplateRef<HTMLElement>('card');
const unique = shallowRef<typeof import('../peek/unique-peek.ts')>();

const shown = computed(() => {
  const current = peek.value;
  if (current === undefined)
    return undefined;

  const name = englishName(current.name, ctx?.known ?? new Set()) ?? current.name;

  return { name, unique: current.unique || ctx?.isUnique(name) === true };
});

// Plain equipment bases have no description page; their Russian names come from the game's base list.
const baseNames = shallowRef(new Map<string, string>());

watch(shown, (current) => {
  if (current && itemInfo(current.name)?.ru === undefined && baseNames.value.size === 0)
    void import('../data/base-names.ru.json').then((loaded) => {
      baseNames.value = new Map(Object.entries(loaded.default.bases).map(([ru, en]) => [en, ru.charAt(0).toUpperCase() + ru.slice(1)]));
    }).catch(() => undefined);

  if (current?.unique && unique.value === undefined)
    void import('../peek/unique-peek.ts').then((loaded) => {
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
    divines: ctx?.priceOf(name),
  };
}

// Runes, soul cores and idols have their own list of effects, one line per kind of equipment.
const augments = shallowRef<Record<string, AugmentText | undefined>>();
watch(shown, (current) => {
  if (current && augments.value === undefined)
    void import('#features/crafting/data/augment-texts.json').then((loaded) => {
      augments.value = loaded.default;
    }).catch(() => undefined);
});
function augmentPeek(name: string, augment: AugmentText) {
  // The line for the item at hand goes first and stands out.
  const cls = peek.value?.anchor.dataset.peekFor ?? '';
  const own = (on: string) => cls !== '' && fits(on, cls);
  const lines = [...augment.lines].sort((a, b) => Number(own(b.on)) - Number(own(a.on)))
    .map(line => ({ en: augment.kind === 'League' ? line.en : `${line.on}: ${line.en}`, ru: augment.kind === 'League' ? line.ru : `${targetsRu[line.on] ?? line.on}: ${line.ru}`, own: own(line.on) }));

  return { name, ru: augment.ru ?? undefined, kind: { en: undefined, ru: kindsRu[augment.kind] }, lines, more: 0, divines: ctx?.priceOf(name), icon: ctx?.spriteFor(name) ?? peek.value?.anchor.querySelector('img')?.src };
}

// The same texts the item card of the catalog shows, cut down to a few lines.
const content = computed(() => {
  if (shown.value === undefined)
    return undefined;

  const { name } = shown.value;
  const augment = shown.value.unique ? undefined : augments.value?.[name];
  if (augment)
    return augmentPeek(name, augment);

  const own = shown.value.unique ? unique.value?.uniquePeek(name) : commonPeek(name);
  if (own === undefined)
    return undefined;

  // An item without stats still says how it is used.
  const usage = own.lines.length === 0 ? itemUsage({ info: itemInfo(name), en: itemInfoEn(name) }) : undefined;
  const lines = usage && shown.value.unique === false ? [usage] : own.lines;
  const base = { ...own, name, ru: own.ru ?? baseNames.value.get(name), icon: ('icon' in own ? own.icon : undefined) ?? ctx?.spriteFor(name) };

  // Jewels such as Heart of the Well list every roll they can get: three of them would say nothing about one item.
  if (lines.length > rollPool)
    return { ...base, lines: [], more: lines.length };

  return { ...base, lines: lines.slice(0, shownLines), more: Math.max(0, lines.length - shownLines) };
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
  // Nothing to say about this name yet, or at all.
  if (peek.value === undefined || content.value === undefined)
    return;

  // Reopening puts the card above a dialog that was opened after it.
  element.hidePopover();
  element.showPopover();
  place();
});

usePeekEvents(place);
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
li.own { padding-left: 6px; border-left: 2px solid var(--gold); }
.blocked-note { border:1px solid var(--line-hover); background:var(--well); border-radius:8px; padding:7px 8px; color:var(--text); }
.blocked-note p[lang=en] { color:var(--muted); font-size:11.5px; }
.more { font-size: 11px; color: var(--muted); }
.price { font-weight: 700; }
</style>

<style>
/* A long press must open the card, not the text selection or the link menu of the phone. */
@media (pointer: coarse) { [data-peek] { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; } }
</style>
