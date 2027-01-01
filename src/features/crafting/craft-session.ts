// The craft in progress outlives a change of the running build (and a reload of the tab),
// so a new version never has to wait for the craft to end and never loses it.
import type { Item } from './sim/index.ts';

import { watch } from 'vue';
import { craftData, refreshed } from './sim/index.ts';

// What one step back restores. Items are never changed in place, so keeping them is enough.
export type Snapshot = { item: Item, at: number, omens: string[], spent: Record<string, number>, log: { name: string, total: number }[], attempts: number, burned?: number };

export type CraftSession = Snapshot & {
  empty?: boolean,
  past: Snapshot[],
  preset: string | undefined,
  cls: string,
  baseIndex: number,
  level: number,
  imported?: Item,
  exceptional?: boolean,
  fullQuality?: boolean,
  held: string,
  tab: string,
  socket?: string,
  query: string,
  message: string,
  ok: boolean,
  basePrice: number | undefined,
};

// Raise the number when the stored shape changes: an older craft is then dropped, not misread.
const key = 'loot-craft-v1';
// Each step back keeps a whole item, so the history is cut to stay within the storage quota.
const steps = 100;

// The item in hand, the steps back and the pasted one all move to the bases of this build. The steps
// back share the skill the item got, so going back does not change it.
export function renewed(craft: CraftSession): CraftSession {
  const item = refreshed(craftData.bases, craft.item);
  const past = (craft.past ?? []).map(step => ({ ...step, item: refreshed(craftData.bases, step.item.base.name === item.base.name ? { ...step.item, grant: step.item.grant ?? item.grant } : step.item) }));

  return { ...craft, item, past, imported: craft.imported && refreshed(craftData.bases, craft.imported) };
}

export function readCraft(): CraftSession | undefined {
  try {
    const craft = JSON.parse(sessionStorage.getItem(key) ?? 'null') as CraftSession | null;

    return craft ? renewed(craft) : undefined;
  } catch {
    return undefined;
  }
}

export function keepCraft(state: () => CraftSession): void {
  watch(state, (craft) => {
    // Without storage the craft lives as long as the page does.
    try {
      sessionStorage.setItem(key, JSON.stringify({ ...craft, past: craft.past.slice(-steps) }));
    } catch {
    }
  }, { deep: true, immediate: true });
}
