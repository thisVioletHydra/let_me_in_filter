import type { ItemDescription } from '#studio/node/studio-descriptions';

import { shallowRef } from 'vue';

import reference from '../../data/reference-items.json';

const extraRu: Record<string, ItemDescription> = reference.ru;
const extraEn: Record<string, EnglishDescription> = reference.en;

// Official Russian texts from poe2db (pnpm studio:descriptions), loaded as their own chunk after start-up.
const byName = shallowRef<Record<string, ItemDescription | undefined>>({});

// English texts from the same poe2db pages (pnpm studio:descriptions), shown next to the Russian ones.
type EnglishDescription = Omit<ItemDescription, 'ru'> & { en: string };

const byNameEn = shallowRef<Record<string, EnglishDescription | undefined>>({});

// Without the texts Studio still works; the item card just shows no description.
import('../../data/item-descriptions.ru.json').then((texts) => {
  byName.value = texts.default;
}).catch(() => undefined);

import('../../data/item-descriptions.en.json').then((texts) => {
  byNameEn.value = texts.default;
}).catch(() => undefined);

// Empty until the Russian texts arrive; reading it inside computed or a template picks them up.
export function russianTexts(): Record<string, ItemDescription | undefined> {
  return byName.value;
}

// Leveled names such as "Thaumaturgic Flux (Level 20)" share their base page.
export function itemInfo(name: string): ItemDescription | undefined {
  const own = byName.value[name] ?? byName.value[name.replace(/ \(Level \d+\)$/u, '')];

  // Some market items have a page with no text at all; the reference card fills the gap.
  return own && (own.stats.length > 0 || own.hint) ? own : extraRu[name] ?? own;
}

export function itemInfoEn(name: string): EnglishDescription | undefined {
  return byNameEn.value[name] ?? byNameEn.value[name.replace(/ \(Level \d+\)$/u, '')] ?? extraEn[name];
}

export function describedItems(): string[] {
  return [...new Set([...Object.keys(byName.value), ...Object.keys(extraRu)])];
}
