import type { ItemDescription } from '#studio/studio-descriptions';

import { shallowRef } from 'vue';

// Official Russian texts from poe2db (pnpm studio:descriptions), loaded as their own chunk after start-up.
const byName = shallowRef<Record<string, ItemDescription | undefined>>({});

// English texts from the same poe2db pages (pnpm studio:descriptions), shown next to the Russian ones.
export type EnglishDescription = Omit<ItemDescription, 'ru'> & { en: string };

const byNameEn = shallowRef<Record<string, EnglishDescription | undefined>>({});

// Without the texts Studio still works; the item card just shows no description.
import('../data/item-descriptions.ru.json').then((texts) => {
  byName.value = texts.default;
}).catch(() => undefined);

import('../data/item-descriptions.en.json').then((texts) => {
  byNameEn.value = texts.default;
}).catch(() => undefined);

// Leveled names such as "Thaumaturgic Flux (Level 20)" share their base page.
export function itemInfo(name: string): ItemDescription | undefined {
  return byName.value[name] ?? byName.value[name.replace(/ \(Level \d+\)$/u, '')];
}

export function itemInfoEn(name: string): EnglishDescription | undefined {
  return byNameEn.value[name] ?? byNameEn.value[name.replace(/ \(Level \d+\)$/u, '')];
}

export function describedItems(): string[] {
  return Object.keys(byName.value);
}
