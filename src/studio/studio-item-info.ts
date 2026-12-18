import type { ItemDescription } from '#studio/studio-descriptions';

import { shallowRef } from 'vue';

// Official Russian texts from poe2db (pnpm studio:descriptions), loaded as their own chunk after start-up.
const byName = shallowRef<Record<string, ItemDescription | undefined>>({});

// Without the texts Studio still works; the item card just shows no description.
import('../data/item-descriptions.ru.json').then((texts) => {
  byName.value = texts.default;
}).catch(() => undefined);

// Leveled names such as "Thaumaturgic Flux (Level 20)" share their base page.
export function itemInfo(name: string): ItemDescription | undefined {
  return byName.value[name] ?? byName.value[name.replace(/ \(Level \d+\)$/u, '')];
}

export function describedItems(): string[] {
  return Object.keys(byName.value);
}
