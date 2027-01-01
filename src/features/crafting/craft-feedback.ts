// The emulator's answer to an action, in one place so new items and presets get it for free. It stays calm:
// no flashes, only the changed lines of the item take a colour and ease back to their own.
import type { Item, Mod } from './sim/index.ts';

import { onBeforeUnmount, shallowRef } from 'vue';
import { modText } from './sim/index.ts';

// Long enough to find the line; the next action restarts it, so quick clicks never blink.
const held = 1200;

export function lineKey(item: Item, mod: Mod): string {
  return mod.hidden === true ? 'hidden' : modText(item, mod);
}

// Same identity as the modifier row: rolls and display labels may change, the affix/group/text are stable.
export const modIdentity = (mod: Mod): string => `${mod.affix}|${mod.group}|${mod.text}`;

export function newlyFractured(before: Item, after: Item): string | undefined {
  const prior = new Map(before.mods.map(mod => [modIdentity(mod), mod.fractured === true]));
  const found = after.mods.find(mod => mod.fractured === true && prior.get(modIdentity(mod)) === false);

  return found === undefined ? undefined : modIdentity(found);
}

export function useCraftFeedback() {
  const marked = shallowRef(new Set<string>());
  const strike = shallowRef<{ key: string, id: number }>();
  let strikeId = 0;
  let timer: number | undefined;
  function clear(): void {
    window.clearTimeout(timer);
    marked.value = new Set();
    strike.value = undefined;
  }

  onBeforeUnmount(clear);

  return {
    marked,
    strike,
    clear,
    // Compares the item before and after, so only what really changed is marked.
    changed: (before: Item, after: Item, currency?: string): void => {
      const known = new Set(before.mods.map(mod => lineKey(before, mod)));
      window.clearTimeout(timer);
      const fracture = currency === 'Fracturing Orb' ? newlyFractured(before, after) : undefined;
      strike.value = fracture === undefined || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? undefined : { key: fracture, id: ++strikeId };
      marked.value = new Set(after.mods.map(mod => lineKey(after, mod)).filter(line => !known.has(line)));
      timer = window.setTimeout(clear, held);
    },
  };
}
