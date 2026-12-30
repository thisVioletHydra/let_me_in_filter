// The craft in progress outlives a change of the running build (and a reload of the tab),
// so a new version never has to wait for the craft to end and never loses it.
import { watch } from 'vue';

import type { Item } from './sim/index.ts';

// What one step back restores. Items are never changed in place, so keeping them is enough.
export type Snapshot = { item: Item, at: number, omens: string[], spent: Record<string, number>, log: { name: string, total: number }[], attempts: number, burned?: number };

type CraftSession = Snapshot & {
  past: Snapshot[], preset: string | undefined, cls: string, baseIndex: number, level: number,
  imported?: Item, exceptional?: boolean, fullQuality?: boolean, held: string, tab: string, socket?: string, query: string, message: string, ok: boolean, basePrice: number | undefined,
};

// Raise the number when the stored shape changes: an older craft is then dropped, not misread.
const key = 'loot-craft-v1';
// Each step back keeps a whole item, so the history is cut to stay within the storage quota.
const steps = 100;

export function readCraft(): CraftSession | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

export function keepCraft(state: () => CraftSession): void {
  watch(state, (craft) => {
    try {
      sessionStorage.setItem(key, JSON.stringify({ ...craft, past: craft.past.slice(-steps) }));
    } catch {
      // Without storage the craft lives as long as the page does.
    }
  }, { deep: true });
}
