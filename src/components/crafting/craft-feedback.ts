// One place that decides how the emulator answers an action, so new items and presets get it for free.
// Strength follows the weight of the action: a plain use flashes softly, a turning point glows.
import { shallowRef } from 'vue';

import { maxQuality, modText } from '../../studio/crafting-sim/item.ts';
import type { Item, Mod } from '../../studio/crafting-sim/item.ts';

export type Feel = 'use' | 'big' | 'fail' | 'back' | 'new';
export type Feedback = { id: number, feel: Feel, tint: string, lines: Set<string>, quality: boolean };

// Theme colours only, by the family of the thing used.
const tints: [RegExp, string][] = [
  [/Vaal Orb|Infuser|Mirror/u, 'var(--loss)'],
  [/Catalyst|Whetstone|Etcher|Scrap|Jawbone|Rib|Collarbone|^reveal$/u, 'var(--gain)'],
  [/Essence|Alloy|Flux|Omen|Rune|Core|Idol/u, 'var(--accent)'],
];
const tintOf = (name: string) => tints.find(([family]) => family.test(name))?.[1] ?? 'var(--gold)';

export function lineKey(item: Item, mod: Mod): string {
  return mod.hidden === true ? 'hidden' : modText(item, mod);
}

function turningPoint(before: Item, after: Item): boolean {
  const locked = (item: Item) => [item.corrupted, item.sanctified, item.mirrored, item.destroyed].some(Boolean);
  const full = after.quality >= maxQuality(after) && before.quality < after.quality;

  return full || before.rarity !== after.rarity || locked(after);
}

export function useCraftFeedback() {
  const feedback = shallowRef<Feedback>({ id: 0, feel: 'new', tint: '', lines: new Set(), quality: false });
  function feel(kind: Feel, tint = 'var(--muted)', lines = new Set<string>(), quality = false): void {
    feedback.value = { id: feedback.value.id + 1, feel: kind, tint, lines, quality };
  }

  return {
    feedback,
    feel,
    // Compares the item before and after, so only what really changed lights up.
    changed: (name: string, before: Item, after: Item, big = false): void => {
      const known = new Set(before.mods.map(mod => lineKey(before, mod)));
      const lines = new Set(after.mods.map(mod => lineKey(after, mod)).filter(line => !known.has(line)));
      feel(big || turningPoint(before, after) ? 'big' : 'use', tintOf(name), lines, before.quality !== after.quality);
    },
  };
}
